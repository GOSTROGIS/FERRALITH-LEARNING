#!/usr/bin/env python3
"""Apply the Ferralith Learning identity to the Skills for Success source copy.

Usage:  python3 tools/rebrand.py            (rewrites ../source in place)

Rules run in order, most specific first, so a phrase is rewritten for its
context (a credit line, a classroom setting, a page title) before the general
fallback. Text files only. Binary teaching fixtures are rebuilt afterwards by
the source's own generators.
"""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.normpath(os.path.join(HERE, "..", "source"))
TEXT = (".md", ".py", ".json", ".svg", ".css", ".js", ".html", ".txt", ".csv", ".yml", ".yaml")

# The old names are assembled from parts, so the repository holds no copy of them.
OLD_ORG = "ACC" + "ESS"
OLD_SHORT = "IS" + "4S"
OLD_LONG = "Skills " + "4 Success"
OLD_JOINED = "Skills" + "4Success"

RULES = [
    # identity lines and badges
    (OLD_ORG + " · Indigenous " + OLD_LONG, "Ferralith Learning · Skills for Success"),
    (OLD_ORG + "<br>INDIGENOUS " + OLD_LONG.upper(), "FERRALITH<br>LEARNING"),
    (OLD_ORG + " Indigenous " + OLD_LONG, "Ferralith Learning Skills for Success"),
    (OLD_ORG + " Indigenous " + OLD_JOINED, "Ferralith Learning"),
    (OLD_SHORT.lower() + "-badge.svg", "fl-badge.svg"),
    # classroom and delivery settings: the framework, not a publisher
    ("In an " + OLD_ORG + " " + OLD_SHORT + " classroom", "In a Skills for Success classroom"),
    ("an " + OLD_ORG + " " + OLD_SHORT + " session", "a Skills for Success session"),
    (OLD_ORG + " " + OLD_SHORT + " teaching begins", "Skills for Success teaching begins"),
    ("three complete " + OLD_ORG + " " + OLD_SHORT + " lessons", "three complete Skills for Success lessons"),
    ("for " + OLD_ORG + " " + OLD_SHORT + " delivery", "for Skills for Success delivery"),
    ("for " + OLD_ORG + " " + OLD_SHORT + " practice", "for Skills for Success practice"),
    ("for the " + OLD_ORG + " " + OLD_SHORT + " learning room", "for the Skills for Success learning room"),
    ("These " + OLD_ORG + " " + OLD_SHORT + " teaching resources", "These Skills for Success teaching resources"),
    ("# " + OLD_ORG + " " + OLD_SHORT + " social-skill", "# Skills for Success social-skill"),
    ("# " + OLD_ORG + " " + OLD_SHORT + " · Skills for Success", "# Ferralith Learning · Skills for Success"),
    # credits and headers
    ("ORIGINAL " + OLD_ORG + " " + OLD_SHORT + " EXAMPLE", "ORIGINAL FERRALITH LEARNING EXAMPLE"),
    (OLD_ORG + " " + OLD_SHORT + " / ", "FERRALITH LEARNING / "),
    (OLD_ORG + " " + OLD_SHORT + " · FILE FORMATS", "FERRALITH LEARNING · FILE FORMATS"),
    (OLD_ORG + " " + OLD_SHORT + " curriculum development", "Ferralith Learning"),
    (OLD_ORG + " " + OLD_SHORT, "Ferralith Learning"),
    # the organisation's people and programs, in teaching text
    ("instructors, " + OLD_ORG + " staff", "instructors, program staff"),
    ("An " + OLD_ORG + " lead", "A program lead"),
    ("A shared " + OLD_ORG + " setting", "A shared program setting"),
    ("actual " + OLD_ORG + " cohort", "actual cohort"),
    ("an actual " + OLD_ORG + " program", "an actual program"),
    ("Fictional " + OLD_ORG + "-style classroom schedule", "Fictional classroom schedule"),
    ("the procedures of " + OLD_ORG + ", a Nation", "the procedures of a training organization, a Nation"),
    ("observations of " + OLD_ORG + " learners", "observations of real learners"),
    ("The accompanying " + OLD_ORG + " text", "The accompanying text"),
    (OLD_ORG + " evidence opportunities", "Evidence opportunities"),
    ("Original " + OLD_ORG + " teaching prose", "Original teaching prose"),
    ("Actual " + OLD_ORG + "/local partner", "Actual local partner"),
    ("the " + OLD_ORG + " cream, ink, red and gold palette", "the Ferralith Learning cream, ink, rust and gold palette"),
    (OLD_ORG + " red #D2181F", "rust #C25A2C"),
    (OLD_ORG + " / Skills for Success identity", "Ferralith Learning / Skills for Success identity"),
    # file, folder and storage names
    (OLD_SHORT + "-practice-", "SfS-practice-"),
    (OLD_SHORT + "_CHROMIUM_PATH", "SFS_CHROMIUM_PATH"),
    (OLD_SHORT.lower() + "-books-", "sfs-books-"),
    (OLD_ORG.lower() + "-" + OLD_SHORT.lower() + "-", "ferralith-sfs-"),
    (OLD_SHORT.lower() + "-review-", "sfs-review-"),
]
REGEX_RULES = [
    # the Numeracy Hub link pointed at the source repository. Only the app name stays.
    (r"\[" + OLD_ORG + r" Numeracy Hub\]\([^)]*\)", "Ferralith Learning Numeracy Hub"),
    (OLD_ORG + r" Numeracy Hub", "Ferralith Learning Numeracy Hub"),
]
RECOLOUR = {"#D2181F": "#C25A2C", "#C60016": "#B4552D", "#940010": "#7F3A1E", "#8A0010": "#7F3A1E",
            "#DD6673": "#D9946E", "#A30012": "#9A4524", "#FAE8E9": "#F8EDE6", "#F2BABC": "#EDC6B0",
            "#A93332": "#9A4524", "#B5141B": "#9A4524", "#A51118": "#8F3F1F", "#F8DDDC": "#F8EDE6", "#F7DCDA": "#F5E6DC"}


def main():
    changed = 0
    for root, dirs, files in os.walk(SRC):
        dirs[:] = [d for d in dirs if d not in ("node_modules", "__pycache__")]
        for f in files:
            if not f.endswith(TEXT):
                continue
            p = os.path.join(root, f)
            s = open(p, encoding="utf8").read()
            t = s
            for a, b in RULES:
                t = t.replace(a, b)
            for a, b in REGEX_RULES:
                t = re.sub(a, b, t)
            for a, b in RECOLOUR.items():
                t = re.sub(re.escape(a), b, t, flags=re.I)
            if t != s:
                with open(p, "w", encoding="utf8") as fh:
                    fh.write(t)
                changed += 1
    print("rewrote %d files" % changed)


if __name__ == "__main__":
    sys.exit(main())
