"""Rebuild every photo slot in public/media from Greenwood Hills School's own photographs.

Reads originals from ../_source/greenwood (downloaded from greenwoodhillsschool.com, plus one campus photo
supplied by the client), writes public/media/<key>.jpg and src/content/media.generated.json.

Each slot keeps the aspect ratio it had before (so layouts do not move) and is cropped around a focus point.
Photos are never upscaled; the long edge is capped at 2400px. Pillow does not copy EXIF/GPS metadata.
Run: python -I scripts/build-media-greenwood.py
"""
import json
import os

from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(HERE)
SRC = os.path.join(os.path.dirname(WEB), "_source", "greenwood")
OUT = os.path.join(WEB, "public", "media")
REG = os.path.join(WEB, "src", "content", "media.generated.json")
MAX_EDGE = 2400
CREST_GREEN = (15, 90, 42)

# Source photo -> (file, true description used as alt text)
S = {
    "campus": ("campus.webp", "The Greenwood Hills School buildings and lawn below the forested Shivalik hills"),
    "ground": ("user-football-ground.png", "Girls' football on the school ground in front of the main building"),
    "cricket": ("cricket.webp", "A cricket match on the 60,000 sq ft school ground"),
    "basketball": ("basketball.webp", "Basketball practice on the school court beside the classroom blocks"),
    "fencing": ("fencing.webp", "A fencing bout at a Fencing Association of Uttarakhand event"),
    "skating": ("roller-skating.webp", "Students in helmets and pads line up for roller skating"),
    "taekwondo": ("taekwondo.webp", "Taekwondo practice in white uniforms on the school court"),
    "activity-room": ("activity-room.webp", "The colourful activity room for the youngest learners"),
    "chem-lab": ("chemistry-lab.webp", "The chemistry laboratory"),
    "computer-lab": ("computer-lab.webp", "The computer lab with networked computers"),
    "library": ("library.webp", "The school library: shelves of books and long reading tables"),
    "classroom-tall": ("classroom.webp", "Primary students writing at their desks"),
    "biology-tall": ("biology-learning.webp", "Students in red blazers at a biology lesson"),
    "writing-tall": ("english-creative-writing.webp", "Students at an English creative-writing and spell-bee competition"),
    "activity-tall": ("student-activity.webp", "Students at work during an activity in class"),
    "lab-experiment": ("lab-experiment.webp", "Students working at an experiment in the lab"),
    "bio-lab": ("students-in-biology-lab.webp", "A teacher explains a model to students in the biology lab"),
    "chem-students": ("students-in-chemistry-lab.webp", "Students in lab coats at work in the chemistry lab"),
    "comp-students": ("students-in-computer-lab.webp", "Students in blazers at the computers in the computer lab"),
    "lib-students": ("students-in-library.webp", "Students reading in the school library"),
    "phys-students": ("students-in-physics-lab.webp", "Students build circuits with their teacher in the physics lab"),
    "buses": ("school-buses.webp", "The school's yellow bus fleet parked on campus"),
    "gps": ("live-gps-tracking.webp", "Live GPS tracking of a school bus on a phone"),
    "cctv": ("security-cameras.webp", "A CCTV camera on the school campus"),
    "gate": ("security-check.webp", "Security staff check students at the school gate"),
    "principal": ("girish-ahuja.webp", "Mr. Girish Ahuja, Principal"),
    "advisor": ("nidhi-nanda.webp", "Mrs. Nidhi Nanda, Academic Advisor"),
    "g-activity": ("gallery/activity.webp", "Students in costume on the Greenwood Hills School stage"),
    "g-awards": ("gallery/awards-ceremony.webp", "Two students receive a trophy at an awards ceremony"),
    "g-chess-1": ("gallery/chess-competition-1.webp", "A student plays at the school chess competition"),
    "g-chess-2": ("gallery/chess-competition-2.webp", "Chess competition players with their certificates"),
    "g-kids": ("gallery/children-activity.webp", "Early-years children in festive costume on stage"),
    "g-classroom": ("gallery/classroom.webp", "Students at work in a bright classroom"),
    "g-cricket-guests": ("gallery/cricket-tournament.webp", "Guests at the cricket tournament on the school lawn"),
    "g-ddpsa-1": ("gallery/ddpsa-inter-school-cricket-tournament-1.webp", "Teams line up at the DDPSA inter-school cricket tournament"),
    "g-ddpsa-2": ("gallery/ddpsa-inter-school-cricket-tournament-2.webp", "Cricket teams with their trophies at the DDPSA inter-school tournament"),
    "g-dance": ("gallery/experience-day-1.webp", "A folk dance in red and black at Experience Day"),
    "g-show": ("gallery/experience-day-2.webp", "Students perform on stage at Experience Day"),
    "g-models": ("gallery/experience-day-3.webp", "Senior students present their maths models at Experience Day"),
    "g-satellite": ("gallery/experience-day-4.webp", "Students with their satellite-communication model at Experience Day"),
    "g-hindi-award": ("gallery/hindi-pakhwara-1.webp", "A student receives a certificate during Hindi Pakhwara"),
    "g-hindi": ("gallery/hindi-pakhwara.webp", "A Hindi Pakhwara performance in the school courtyard"),
    "g-independence": ("gallery/independence-day.webp", "Independence Day celebrations in front of the school"),
    "g-talk": ("gallery/major-abhimanyu-op-sindoor.webp", "Students listen to a talk by Major Abhimanyu"),
    "g-media": ("gallery/media-workshop.webp", "Students and teachers after the media workshop"),
    "g-minilab": ("gallery/mini-lab.webp", "Students in lab coats run the mini lab"),
    "g-assembly": ("gallery/morning-assembly.webp", "The whole school in red at morning assembly on the field"),
    "g-natak": ("gallery/nukkad-natak.webp", "A nukkad natak (street play) on cleanliness"),
    "g-ptm": ("gallery/ptm.webp", "Parents at a parent–teacher meeting presentation"),
    "g-rakhi": ("gallery/rakhi-making.webp", "Early-years children show the rakhi plate they made"),
    "g-science": ("gallery/science-exhibition.webp", "Visitors at the biology department's science exhibition"),
    "g-toi-1": ("gallery/times-of-india-awards-1.webp", "A student is honoured at the Times Achievers awards 2026"),
    "g-toi": ("gallery/times-of-india-awards.webp", "A student receives a Times Achievers award 2026"),
    "g-trees": ("gallery/tree-plantation-drive.webp", "Students and staff at the tree plantation drive"),
    "crest": ("logo.png", "The Greenwood Hills School crest: Dedicated to Excellence"),
}

# key -> (source id, focus x, focus y, tags). Focus is where the crop is centred (0..1).
# The old registry's width/height give each slot's aspect ratio.
K = {
    # campus
    "campus-main": ("campus", 0.5, 0.52, ["campus", "hero"]),
    "campus-grounds": ("cricket", 0.5, 0.5, ["campus"]),
    "campus-grounds-2": ("basketball", 0.5, 0.45, ["campus"]),
    "campus-sportsday": ("g-assembly", 0.5, 0.5, ["campus", "sports"]),
    "campus-sprint": ("g-ddpsa-1", 0.5, 0.5, ["campus", "sports"]),
    # early years
    "kg-hands": ("g-rakhi", 0.62, 0.5, ["kindergarten", "art"]),
    "kg-hands-2": ("g-kids", 0.35, 0.5, ["kindergarten", "art"]),
    "kg-jars": ("g-rakhi", 0.5, 0.5, ["kindergarten", "science"]),
    "kg-experiment": ("g-kids", 0.65, 0.5, ["kindergarten", "science"]),
    "kg-room": ("activity-room", 0.5, 0.5, ["kindergarten", "campus"]),
    "kg-smile": ("g-rakhi", 0.3, 0.5, ["kindergarten"]),
    "kg-teacher": ("g-rakhi", 0.5, 0.5, ["kindergarten", "science"]),
    "kg-activity": ("g-kids", 0.5, 0.5, ["kindergarten"]),
    "kg-craft": ("activity-room", 0.4, 0.5, ["kindergarten", "art"]),
    "kg-lab-wide": ("g-kids", 0.5, 0.5, ["kindergarten", "science"]),
    "kg-day": ("g-kids", 0.5, 0.45, ["kindergarten"]),
    "kg-room-2": ("activity-room", 0.6, 0.5, ["kindergarten"]),
    "kg-room-3": ("g-rakhi", 0.5, 0.5, ["kindergarten"]),
    "kg-paint": ("g-rakhi", 0.75, 0.5, ["kindergarten", "art"]),
    "kg-class-wide": ("activity-room", 0.5, 0.5, ["kindergarten"]),
    # academics
    "class-writing": ("g-classroom", 0.5, 0.5, ["academics"]),
    "class-seniors": ("lib-students", 0.5, 0.5, ["academics"]),
    "class-primary": ("g-classroom", 0.45, 0.5, ["academics"]),
    "lab-chemistry": ("chem-students", 0.3, 0.5, ["academics", "labs"]),
    "library": ("library", 0.5, 0.5, ["academics", "library"]),
    "library-books": ("library", 0.72, 0.5, ["academics", "library"]),
    "smartclass": ("phys-students", 0.5, 0.5, ["academics", "technology"]),
    "smartclass-2": ("comp-students", 0.5, 0.5, ["academics", "technology"]),
    "ict": ("computer-lab", 0.5, 0.5, ["academics", "technology"]),
    "speech": ("g-independence", 0.5, 0.5, ["leadership", "events"]),
    # sport
    "sport-basketball": ("basketball", 0.33, 0.5, ["sports"]),
    "sport-dribble": ("basketball", 0.62, 0.5, ["sports"]),
    "sport-hurdles": ("skating", 0.5, 0.5, ["sports"]),
    "sport-longjump": ("taekwondo", 0.5, 0.5, ["sports"]),
    "sport-jump": ("taekwondo", 0.3, 0.5, ["sports"]),
    "sport-yoga": ("taekwondo", 0.5, 0.5, ["sports"]),
    "sport-pyramid": ("g-ddpsa-2", 0.5, 0.5, ["sports", "hero"]),
    "sport-pyramid-2": ("g-ddpsa-2", 0.5, 0.5, ["sports"]),
    "sport-flag": ("g-assembly", 0.5, 0.5, ["sports"]),
    "sport-football": ("ground", 0.5, 0.6, ["sports"]),
    "sport-torch": ("fencing", 0.5, 0.5, ["sports", "events"]),
    "sport-torchrun": ("skating", 0.5, 0.5, ["sports", "events"]),
    "sport-volley": ("fencing", 0.62, 0.5, ["sports"]),
    "sport-serve": ("skating", 0.4, 0.5, ["sports"]),
    "sport-play": ("cricket", 0.5, 0.5, ["sports"]),
    "sport-yellow": ("skating", 0.55, 0.5, ["sports"]),
    "sport-field-girl": ("ground", 0.5, 0.6, ["sports"]),
    "sport-yoga-2": ("taekwondo", 0.5, 0.5, ["sports"]),
    "sport-flag-2": ("g-independence", 0.5, 0.5, ["sports"]),
    "sport-hoop": ("skating", 0.5, 0.5, ["sports"]),
    "sport-hoop-2": ("basketball", 0.5, 0.5, ["sports"]),
    "march-past": ("g-assembly", 0.5, 0.5, ["sports", "events"]),
    "march-past-2": ("g-assembly", 0.5, 0.5, ["sports", "events"]),
    "march-flags": ("g-independence", 0.5, 0.5, ["sports", "events"]),
    "march-house": ("g-trees", 0.5, 0.5, ["events"]),
    "sportsday-tent": ("ground", 0.5, 0.55, ["sports", "events"]),
    "sportsday-crowd": ("g-cricket-guests", 0.5, 0.5, ["events"]),
    # culture
    "stage-red": ("g-dance", 0.5, 0.5, ["culture"]),
    "stage-green": ("g-hindi", 0.5, 0.5, ["culture"]),
    "stage-colour": ("g-kids", 0.5, 0.5, ["culture"]),
    "stage-orange": ("g-show", 0.5, 0.5, ["culture"]),
    "stage-wide": ("g-activity", 0.5, 0.5, ["culture"]),
    "stage-glow": ("g-dance", 0.5, 0.5, ["culture"]),
    "stage-ensemble": ("g-activity", 0.5, 0.5, ["culture"]),
    "stage-pink": ("g-show", 0.5, 0.5, ["culture"]),
    "stage-acro": ("g-dance", 0.5, 0.5, ["culture"]),
    "stage-fire": ("g-activity", 0.5, 0.5, ["culture", "hero"]),
    "stage-farewell": ("g-dance", 0.5, 0.5, ["culture"]),
    "stage-white": ("g-natak", 0.5, 0.5, ["culture"]),
    "stage-spot": ("g-hindi", 0.5, 0.5, ["culture"]),
    "stage-yellow": ("g-kids", 0.5, 0.5, ["culture"]),
    "stage-yellow-2": ("g-hindi", 0.5, 0.5, ["culture"]),
    "stage-red-2": ("g-dance", 0.5, 0.5, ["culture"]),
    "stage-row": ("g-activity", 0.5, 0.5, ["culture"]),
    "dance-solo": ("g-show", 0.85, 0.5, ["culture"]),
    "dance-practice": ("g-dance", 0.5, 0.5, ["culture"]),
    "band": ("g-independence", 0.5, 0.5, ["culture", "events"]),
    "field-dance": ("g-dance", 0.5, 0.5, ["culture"]),
    "field-dance-2": ("g-show", 0.5, 0.5, ["culture"]),
    "field-dance-3": ("g-hindi", 0.5, 0.5, ["culture"]),
    "field-dance-4": ("g-natak", 0.5, 0.5, ["culture"]),
    "field-dance-5": ("g-kids", 0.5, 0.5, ["culture"]),
    # awards and events
    "award-podium": ("g-awards", 0.5, 0.5, ["awards", "sports"]),
    "award-certificate": ("g-hindi-award", 0.5, 0.5, ["awards"]),
    "award-row": ("g-chess-2", 0.5, 0.5, ["awards"]),
    "award-ranking": ("g-toi", 0.5, 0.5, ["awards"]),
    "award-conclave": ("g-toi-1", 0.5, 0.5, ["awards"]),
    "award-conclave-2": ("g-toi", 0.5, 0.5, ["awards"]),
    "award-stage": ("g-toi-1", 0.5, 0.5, ["awards"]),
    "award-stage-2": ("g-toi", 0.5, 0.5, ["awards"]),
    "award-class": ("g-ddpsa-2", 0.5, 0.5, ["awards"]),
    "award-class-2": ("g-media", 0.5, 0.5, ["awards"]),
    "award-handshake": ("g-hindi-award", 0.5, 0.5, ["awards"]),
    "award-staff": ("g-media", 0.5, 0.5, ["events"]),
    "farewell-pair": ("g-models", 0.5, 0.5, ["events"]),
    "farewell-walk": ("g-show", 0.5, 0.5, ["events"]),
    "farewell-friends": ("g-satellite", 0.5, 0.5, ["events"]),
    "farewell-arch": ("g-minilab", 0.5, 0.5, ["events"]),
    "farewell-stage": ("g-show", 0.85, 0.5, ["events"]),
    "farewell-saree": ("g-hindi", 0.8, 0.5, ["events"]),
    "farewell-award": ("g-awards", 0.5, 0.5, ["events", "awards"]),
    "farewell-class": ("g-ddpsa-2", 0.5, 0.5, ["events"]),
    "farewell-hall": ("g-talk", 0.5, 0.5, ["events"]),
    "student-tie": ("writing-tall", 0.5, 0.5, ["students"]),
    "student-bag": ("gate", 0.55, 0.5, ["students"]),
    "students-line": ("bio-lab", 0.5, 0.5, ["students"]),
    "students-assembly": ("g-assembly", 0.5, 0.5, ["students", "events"]),
    "guests": ("g-cricket-guests", 0.5, 0.5, ["events"]),
    # leadership: the school has published two portraits; the other slots show the crest
    "leader-principal-2": ("principal", 0.5, 0.35, ["leadership"]),
    "leader-principal": ("principal", 0.5, 0.35, ["leadership"]),
    "leader-director": ("advisor", 0.5, 0.35, ["leadership"]),
    "leader-chairman": ("crest", 0.5, 0.5, ["leadership"]),
    "leader-headmistress": ("crest", 0.5, 0.5, ["leadership"]),
    "leader-coordinator": ("crest", 0.5, 0.5, ["leadership"]),
    "cbse-certificate": ("crest", 0.5, 0.5, ["awards"]),
    # the old campus film's stills (16:9)
    "film-campus": ("campus", 0.5, 0.5, ["campus", "film"]),
    "film-campus-2": ("ground", 0.5, 0.45, ["campus", "film"]),
    "film-lab-teacher": ("bio-lab", 0.5, 0.5, ["academics", "labs", "film"]),
    "film-drama": ("g-natak", 0.5, 0.5, ["culture", "film"]),
    "film-kg": ("g-kids", 0.5, 0.5, ["kindergarten", "film"]),
    "film-badminton": ("basketball", 0.5, 0.5, ["sports", "film"]),
    "film-lab-hands": ("phys-students", 0.5, 0.5, ["academics", "labs", "film"]),
    "film-lab-beaker": ("chem-students", 0.5, 0.5, ["academics", "labs", "film"]),
    "film-lab-pour": ("g-minilab", 0.5, 0.5, ["academics", "labs", "film"]),
    "film-guitar": ("g-independence", 0.5, 0.5, ["culture", "music", "film"]),
    "film-keys": ("comp-students", 0.5, 0.5, ["academics", "technology", "film"]),
    "film-badminton-2": ("fencing", 0.5, 0.5, ["sports", "film"]),
    "film-cricket": ("cricket", 0.5, 0.5, ["sports", "film"]),
    "film-header": ("g-ddpsa-1", 0.5, 0.5, ["sports", "film"]),
    "film-run": ("skating", 0.5, 0.5, ["sports", "film"]),
    "film-football": ("ground", 0.5, 0.55, ["sports", "film"]),
    "film-play": ("taekwondo", 0.5, 0.5, ["sports", "film"]),
    # direction D stage cards, E and day images
    "d-stage-kindergarten": ("g-rakhi", 0.55, 0.5, ["kindergarten"]),
    "d-stage-primary": ("classroom-tall", 0.5, 0.5, ["academics"]),
    "d-stage-middle": ("writing-tall", 0.5, 0.6, ["academics"]),
    "d-stage-senior": ("chem-students", 0.3, 0.5, ["academics", "labs"]),
    "e-adm-classroom": ("g-classroom", 0.5, 0.5, ["academics"]),
    "day-study": ("lib-students", 0.5, 0.5, ["academics", "library"]),
    "e-day-study": ("classroom-tall", 0.5, 0.5, ["academics"]),
    # new slots that only Greenwood has
    "bus-fleet": ("buses", 0.5, 0.5, ["transport"]),
    "bus-gps": ("gps", 0.5, 0.5, ["transport", "safety"]),
    "cctv": ("cctv", 0.5, 0.5, ["safety"]),
    "gate-security": ("gate", 0.5, 0.5, ["safety"]),
    "lab-chemistry-room": ("chem-lab", 0.5, 0.5, ["academics", "labs"]),
    "lab-biology": ("bio-lab", 0.5, 0.5, ["academics", "labs"]),
    "lab-physics": ("phys-students", 0.5, 0.5, ["academics", "labs"]),
    "lab-experiment": ("lab-experiment", 0.5, 0.5, ["academics", "labs"]),
    "computer-lab": ("comp-students", 0.5, 0.5, ["academics", "technology"]),
    "sport-cricket": ("cricket", 0.5, 0.5, ["sports"]),
    "sport-fencing": ("fencing", 0.5, 0.5, ["sports"]),
    "sport-skating": ("skating", 0.5, 0.5, ["sports"]),
    "sport-taekwondo": ("taekwondo", 0.5, 0.5, ["sports"]),
    "sport-chess": ("g-chess-1", 0.5, 0.5, ["sports"]),
    "sport-football-ground": ("ground", 0.5, 0.5, ["sports", "campus"]),
    "event-science": ("g-science", 0.5, 0.5, ["events", "academics"]),
    "event-models": ("g-models", 0.5, 0.5, ["events", "academics"]),
    "event-ptm": ("g-ptm", 0.5, 0.5, ["events"]),
    "event-trees": ("g-trees", 0.5, 0.5, ["events"]),
    "event-talk": ("g-talk", 0.5, 0.5, ["events"]),
    "event-hindi": ("g-hindi", 0.5, 0.5, ["events", "culture"]),
    "students-writing": ("writing-tall", 0.5, 0.5, ["academics"]),
    "students-activity": ("activity-tall", 0.5, 0.5, ["academics"]),
    "leader-advisor": ("advisor", 0.5, 0.35, ["leadership"]),
    "crest": ("crest", 0.5, 0.5, ["brand"]),
}

# Aspect ratio for slots that did not exist before.
NEW_ASPECT = {
    "leader-advisor": (2, 3),
    "students-writing": (3, 4),
    "students-activity": (3, 4),
    "crest": (1, 1),
}


def crop_to(im: Image.Image, aspect: float, fx: float, fy: float) -> Image.Image:
    w, h = im.size
    if w / h > aspect:  # too wide: cut the sides
        nw = round(h * aspect)
        x = min(max(round(fx * w - nw / 2), 0), w - nw)
        return im.crop((x, 0, x + nw, h))
    nh = round(w / aspect)
    y = min(max(round(fy * h - nh / 2), 0), h - nh)
    return im.crop((0, y, w, y + nh))


def cap(im: Image.Image) -> Image.Image:
    w, h = im.size
    s = MAX_EDGE / max(w, h)
    return im.resize((round(w * s), round(h * s)), Image.LANCZOS) if s < 1 else im


def crest_card(aspect: float) -> Image.Image:
    """The crest centred on deep green, for leadership slots the school has no photo for."""
    crest = Image.open(os.path.join(SRC, "favicon.png")).convert("RGBA")
    h = 1600
    w = round(h * aspect)
    card = Image.new("RGB", (w, h), CREST_GREEN)
    size = round(min(w, h) * 0.55)
    c = crest.resize((size, size), Image.LANCZOS)
    card.paste(c, ((w - size) // 2, (h - size) // 2), c)
    return card


def portrait_wide(im: Image.Image, aspect: float) -> Image.Image:
    """A tall portrait placed on a blurred, darkened copy of itself to fill a wide frame."""
    w, h = im.size
    tw = round(h * aspect)
    bg = im.resize((tw, round(tw * h / w)), Image.LANCZOS)
    bg = crop_to(bg, aspect, 0.5, 0.4).resize((tw, h)).filter(ImageFilter.GaussianBlur(28))
    bg = Image.eval(bg, lambda v: int(v * 0.55))
    bg.paste(im, ((tw - w) // 2, 0))
    return bg


def main() -> None:
    old = json.load(open(REG, encoding="utf-8"))
    missing = set(old) - set(K)
    if missing:
        raise SystemExit(f"slots without a Greenwood photo: {sorted(missing)}")
    reg = {}
    for key, (sid, fx, fy, tags) in K.items():
        fname, alt = S[sid]
        if key in old:
            aspect = old[key]["width"] / old[key]["height"]
        else:
            a, b = NEW_ASPECT.get(key, (3, 2))
            aspect = a / b
        if sid == "crest" and key != "crest":
            out = crest_card(aspect)
        else:
            im = Image.open(os.path.join(SRC, fname))
            im = im.convert("RGBA") if im.mode in ("P", "LA") else im
            if im.mode == "RGBA":
                flat = Image.new("RGB", im.size, (255, 255, 255) if sid == "crest" else (0, 0, 0))
                flat.paste(im, mask=im.split()[3])
                im = flat
            im = im.convert("RGB")
            src_aspect = im.size[0] / im.size[1]
            if sid in ("principal", "advisor") and aspect > 1.2:
                out = portrait_wide(im, aspect)
            else:
                out = crop_to(im, aspect, fx, fy)
        out = cap(out)
        path = os.path.join(OUT, f"{key}.jpg")
        out.save(path, "JPEG", quality=86, optimize=True, progressive=True)
        reg[key] = {"src": f"/media/{key}.jpg", "width": out.size[0], "height": out.size[1], "alt": alt, "tags": tags}
    with open(REG, "w", encoding="utf-8") as f:
        json.dump(reg, f, indent=1, ensure_ascii=False)
        f.write("\n")
    print(f"{len(reg)} slots written")


if __name__ == "__main__":
    main()
