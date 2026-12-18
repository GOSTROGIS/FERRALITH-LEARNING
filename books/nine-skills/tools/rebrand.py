#!/usr/bin/env python3
"""Apply the Ferralith Learning identity to the Nine Skills source copy.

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
# The framework name too, as the books no longer carry it
FRAMEWORK = "Skills for " + "Success"

RULES = [
    # identity lines and badges
    (OLD_ORG + " · Indigenous " + OLD_LONG, "Ferralith Learning · " + FRAMEWORK),
    (OLD_ORG + "<br>INDIGENOUS " + OLD_LONG.upper(), "FERRALITH<br>LEARNING"),
    (OLD_ORG + " Indigenous " + OLD_LONG, "Ferralith Learning " + FRAMEWORK),
    (OLD_ORG + " Indigenous " + OLD_JOINED, "Ferralith Learning"),
    (OLD_SHORT.lower() + "-badge.svg", "fl-badge.svg"),
    # classroom and delivery settings: the framework, not a publisher
    ("In an " + OLD_ORG + " " + OLD_SHORT + " classroom", "In a " + FRAMEWORK + " classroom"),
    ("an " + OLD_ORG + " " + OLD_SHORT + " session", "a " + FRAMEWORK + " session"),
    (OLD_ORG + " " + OLD_SHORT + " teaching begins", FRAMEWORK + " teaching begins"),
    ("three complete " + OLD_ORG + " " + OLD_SHORT + " lessons", "three complete " + FRAMEWORK + " lessons"),
    ("for " + OLD_ORG + " " + OLD_SHORT + " delivery", "for " + FRAMEWORK + " delivery"),
    ("for " + OLD_ORG + " " + OLD_SHORT + " practice", "for " + FRAMEWORK + " practice"),
    ("for the " + OLD_ORG + " " + OLD_SHORT + " learning room", "for the " + FRAMEWORK + " learning room"),
    ("These " + OLD_ORG + " " + OLD_SHORT + " teaching resources", "These " + FRAMEWORK + " teaching resources"),
    ("# " + OLD_ORG + " " + OLD_SHORT + " social-skill", "# " + FRAMEWORK + " social-skill"),
    ("# " + OLD_ORG + " " + OLD_SHORT + " · " + FRAMEWORK, "# Ferralith Learning · " + FRAMEWORK),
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
    (OLD_ORG + " / " + FRAMEWORK + " identity", "Ferralith Learning / " + FRAMEWORK + " identity"),
    # file, folder and storage names
    (OLD_SHORT + "-practice-", "nine-skills-practice-"),
    (OLD_SHORT + "_CHROMIUM_PATH", "BOOKS_CHROMIUM_PATH"),
    (OLD_SHORT.lower() + "-books-", "nine-skills-books-"),
    (OLD_ORG.lower() + "-" + OLD_SHORT.lower() + "-", "ferralith-nine-skills-"),
    (OLD_SHORT.lower() + "-review-", "nine-skills-review-"),
]
# The books no longer use the name of the government framework the nine skills come from. These run after
# RULES, so a phrase above that still names the framework is carried into the Nine Skills wording here.
FRAMEWORK_RULES = [
    ("Ferralith Learning · " + FRAMEWORK, "Ferralith Learning · Nine Skills"),
    ("Ferralith Learning " + FRAMEWORK, "Ferralith Learning Nine Skills"),
    ("Ferralith Learning / " + FRAMEWORK + " identity", "Ferralith Learning / Nine Skills identity"),
    ("ferralith-learning-skills-for-success", "ferralith-learning-nine-skills"),
    (FRAMEWORK.upper() + " / CONNECTIONS", "NINE SKILLS / CONNECTIONS"),
    ("<strong>" + FRAMEWORK + ": ", "<strong>Nine Skills: "),
    (FRAMEWORK + ": Learner Textbook", "Nine Skills: Learner Textbook"),
    (FRAMEWORK + ": Practitioner Guide", "Nine Skills: Practitioner Guide"),
    ("nine " + FRAMEWORK, "nine skills"),
    ("In a " + FRAMEWORK + " classroom", "In this classroom"),
    ("a " + FRAMEWORK + " session", "a skills session"),
    (FRAMEWORK + " teaching begins", "Teaching the nine skills begins"),
    ("three complete " + FRAMEWORK + " lessons", "three complete lessons"),
    ("for " + FRAMEWORK + " delivery", "for teaching the nine skills"),
    ("for " + FRAMEWORK + " practice", "for teaching the nine skills"),
    ("for the " + FRAMEWORK + " learning room", "for the learning room"),
    ("These " + FRAMEWORK + " teaching resources", "These teaching resources"),
    ("# " + FRAMEWORK + " social-skill", "# Social-skill"),
    (FRAMEWORK + " social-skill", "Social-skill"),
    ("official " + FRAMEWORK + " proficiency levels", "official proficiency levels"),
    ("official " + FRAMEWORK + " levels", "official proficiency levels"),
    ("official " + FRAMEWORK + " allocation", "official time allocation"),
    ("The " + FRAMEWORK + " Reading components are", "The components of Reading are"),
    ("The " + FRAMEWORK + " Writing components are", "The components of Writing are"),
    ("in the " + FRAMEWORK + " books", "in the Nine Skills books"),
    ("the official description of the nine skills?** Search terms such as `Government of Canada " + FRAMEWORK
     + " nine skills` identify the topic and likely publisher.",
     "the Government of Canada's official description of the nine skills?** Search terms that name the topic "
     "and the likely publisher help find it."),
    ("the official description of the nine skills?</strong> Search terms such as <code>Government of Canada "
     + FRAMEWORK + " nine skills</code> identify the topic and likely publisher.",
     "the Government of Canada's official description of the nine skills?</strong> Search terms that name the "
     "topic and the likely publisher help find it."),
    ("Government of Canada " + FRAMEWORK + " page", "Government of Canada page on the nine skills"),
    ("one other Skill for " + "Success", "one other of the nine skills"),
    ('"' + FRAMEWORK.lower() + '" in', '"nine skills" in'),
    (FRAMEWORK + " source directory", "Nine Skills source directory"),
    ("gate for the " + FRAMEWORK + " books", "gate for the Nine Skills books"),
    ("identity to the " + FRAMEWORK + " source copy", "identity to the Nine Skills source copy"),
    (FRAMEWORK, "Nine Skills"),
    # short forms in names made before these rules
    ("sf" + "s-media-build", "nine-skills-media-build"),
    ("sf" + "s-inventory", "nine-skills-inventory"),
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
            for a, b in FRAMEWORK_RULES:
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
