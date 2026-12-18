#!/usr/bin/env python3
"""Play every CNC project to the end in the real simulator and report what happened.

Usage:  python3 apps/cnc-workshop/tests/run-projects.py [site dir] [first id] [last id]

Serves the site folder, loads each project with Trainer.loadTrainingProject, plays it to the
end with the trainer's own interpreter, stock model and setup checker, and records the result.
A project passes when it finishes with no alarm, no compiler alarm, no setup crash and no setup
warning, and the cut changes the stock. Writes tests/project-results.json and exits non-zero
when any project fails.
"""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(HERE, "..", "site")
FIRST = sys.argv[2] if len(sys.argv) > 2 else "CNC-001"
LAST = sys.argv[3] if len(sys.argv) > 3 else "CNC-999"

RUN = """async ([first, last]) => {
  const T = window.Trainer, out = [];
  for (const p of window.CNC_PROJECTS) {
    if (p.id < first || p.id > last) continue;
    const r = {id: p.id, machine: p.machine, title: p.title};
    try {
      T.loadTrainingProject(p);
      const before = T.stockSignature ? T.stockSignature() : null;
      T.manualPlayback(true);
      let s = T.trainingSnapshot(), guard = 0;
      while (!s.finished && !s.alarm && guard < 400) { T.advanceTraining(3600, 0); s = T.trainingSnapshot(); guard++; }
      T.manualPlayback(false);
      Object.assign(r, {finished: s.finished, alarm: s.alarm || null, compilerAlarm: s.compilerAlarm || null,
        setupCrash: !!s.setupCrash, setupWarnings: s.setupWarnings || 0, steps: s.stepCount, seconds: Math.round(s.time),
        removed: T.removedVolume ? T.removedVolume() : null});
      r.pass = !!(s.finished && !s.alarm && !s.compilerAlarm && !s.setupCrash && !s.setupWarnings && s.stepCount > 0 && (r.removed === null || r.removed > 0));
    } catch (e) { r.error = String(e).slice(0, 300); r.pass = false; }
    out.push(r);
    await new Promise(res => setTimeout(res, 0));
  }
  return out;
}"""


def main():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=SITE)
    handler.log_message = lambda *a, **k: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
        g = b.new_page(viewport={"width": 1280, "height": 800})
        errors = []
        g.on("pageerror", lambda e: errors.append(str(e)[:200]))
        g.goto("http://127.0.0.1:%d/index.html" % srv.server_port)
        g.wait_for_function("window.Trainer && window.CNC_PROJECTS")
        g.set_default_timeout(0)
        res = g.evaluate(RUN, [FIRST, LAST])
        b.close()
    srv.shutdown()
    bad = [r for r in res if not r["pass"]]
    json.dump({"projects": res, "pageErrors": errors}, open(os.path.join(HERE, "project-results.json"), "w"), indent=1)
    print("%d projects, %d pass, %d fail, %d page errors" % (len(res), len(res) - len(bad), len(bad), len(errors)))
    for r in bad[:40]:
        print(" FAIL", r["id"], {k: r.get(k) for k in ("finished", "alarm", "compilerAlarm", "setupCrash", "setupWarnings", "steps", "removed", "error")})
    sys.exit(1 if bad or errors else 0)


if __name__ == "__main__":
    main()
