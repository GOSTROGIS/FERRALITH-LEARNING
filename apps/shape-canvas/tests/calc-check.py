"""Every formula row of every shape, at the default sizes and three random sets, keyed on all three calculators.

Run: python3 apps/shape-canvas/tests/calc-check.py [site folder]
Needs Playwright with Chrome. The rows are checked in an order that switches calculator model row by row, which is
what exposed the S-30 key-order bug fixed on 18 December 2026. A row passes when the calculator's screen is within 1%
of the formula's answer (the formula lines use rounded in-between values) or within the R-15 RPN's four-decimal
display. Exits 1 on any failure.
"""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

SITE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "site")
CHECK = '()=>{var E=Shapes,models=SC.Calc.models().map(function(m){return m.id}),bad={},count=0,noseq=0,checked=0;\nfunction num(html){var main=(html.match(/class="tk-lcd">([^<]*)/)||[])[1],exp=(html.match(/<sup>([^<]*)/)||[])[1];if(main==null)return NaN;main=main.replace(/[\\s,\\u2019\']/g,\'\');var rm=/^(-?)(\\d+)\\.(\\d*?)((?:\\d\\u0305)+)$/.exec(main);if(rm){var per=rm[4].replace(/\\u0305/g,\'\'),pre=rm[3],rv=+rm[2]+((+(pre+per))-(+(pre||\'0\')))/(Math.pow(10,pre.length)*(Math.pow(10,per.length)-1));return rm[1]?-rv:rv}if(/[\\u221a\\u03c0]/.test(main)){var js=main.replace(/\\u231f/g,\'/\').replace(/(\\d)\\u221a(\\d+)/g,\'$1*Math.sqrt($2)\').replace(/\\u221a(\\d+)/g,\'Math.sqrt($1)\').replace(/(\\d)\\u03c0/g,\'$1*Math.PI\').replace(/\\u03c0/g,\'Math.PI\');if(!/^[-+*\\/().0-9A-Za-z]*$/.test(js))return NaN;var ev=Function(\'return \'+js)();if(exp)ev*=Math.pow(10,parseFloat(exp));return ev}var ng=/^-/.test(main),fp=main.replace(/^-/,\'\').split(/[u\\u231f]/).map(Number);var v=fp.length===3?fp[0]+fp[1]/fp[2]:fp.length===2?fp[0]/fp[1]:parseFloat(main);if(fp.length>1&&ng)v=-v;if(exp)v*=Math.pow(10,parseFloat(exp));return v}\nE.list().forEach(function(s){for(var t=0;t<4;t++){var p=t?E.random(s.id,\'tenth\'):E.defaults(s.id);if(E.validate(s.id,p))continue;\n var o={type:\'shape\',shape:s.id,params:p};var rows=SC.M.calcFull(s.id,p).items.concat(SC.Laws.items(o));\n rows.forEach(function(it){if(!it.lines||!isFinite(it.value))return;count++;var seq=SC.Calc.seqFor(it.lines,it.value);if(!seq){noseq++;return}\n  models.forEach(function(m){SC.Calc.setModel(m);var v=num(SC.Calc.screenHtml(seq));checked++;\n   var ok=isFinite(v)&&Math.abs(v-it.value)<=Math.max(m===\'hp15c\'?6e-5:1e-6,Math.abs(it.value)*1e-2);\n   if(!ok){var k=s.id+\' \'+it.key+\' \'+m;if(!bad[k])bad[k]={got:v,want:it.value,seq:seq,line:it.lines[it.lines.length-2]||it.lines[0]}}})})}});\nSC.Calc.setModel(\'ti30xa\');\nvar keys=Object.keys(bad);return JSON.stringify({rows:count,noseq:noseq,checked:checked,bad:keys.length,byModel:models.map(function(m){return m+\':\'+keys.filter(function(k){return k.endsWith(\' \'+m)}).length}),sample:keys.slice(0,40).map(function(k){return k+\' got \'+bad[k].got+\' want \'+bad[k].want+\' | \'+bad[k].line+\' | \'+bad[k].seq})},null,1)}'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=os.path.abspath(SITE)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        exe = "/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None
        b = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
        g = b.new_page()
        g.goto("http://127.0.0.1:{}/index.html".format(srv.server_port))
        g.wait_for_timeout(2500)
        r = json.loads(g.evaluate(CHECK))
        b.close()
finally:
    srv.shutdown()
print("{} rows, {} keyed checks on {}, {} problems".format(r["rows"], r["checked"], ", ".join(r["byModel"]), r["bad"]))
for line in r["sample"]:
    print("  " + line)
sys.exit(1 if r["bad"] else 0)
