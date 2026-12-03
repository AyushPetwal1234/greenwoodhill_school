"""Build web-sized, metadata-stripped copies of the chosen school photos.

Reads originals from ../_source/images, writes public/media/<key>.jpg and
src/content/media.generated.json (key -> src, width, height, alt, tags).
Run: python3 -I scripts/build-media.py [key ...]   (needs ImageMagick `magick`)
Pass keys to update only those photos and retain the other registry entries.
Stripping metadata matters: several originals carry iPhone GPS data.
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(HERE)
SRC = os.path.join(os.path.dirname(WEB), "_source", "images")
OUT = os.path.join(WEB, "public", "media")
REG = os.path.join(WEB, "src", "content", "media.generated.json")
LONG_EDGE = 3200  # px wide; 2x a 1600px slot, enough for a full-bleed photo on a Retina laptop
TALL_EDGE = 4320  # px high; lets portraits keep ~2880px of width, since they are often cropped into wide frames

# key, source file, max width, alt text, tags
PICKS = [
    # campus
    ("campus-main", "_global__footer-background.jpg", 2600, "The academic blocks and main field under a clear Doon sky", ["campus", "hero"]),
    ("campus-grounds", "playgroundandauditorium__playground-and-auditorium-2.jpg", 2200, "The school grounds framed by trees", ["campus"]),
    ("campus-grounds-2", "playgroundandauditorium__playground-and-auditorium-3.jpg", 2200, "Playground beside the classroom blocks", ["campus"]),
    ("campus-sportsday", "gallery__gallery-4.webp", 2200, "Sports day on the main field", ["campus", "sports"]),
    ("campus-sprint", "gallery__gallery.webp", 2200, "A sprint on the main field with the school behind", ["campus", "sports"]),
    # kindergarten
    ("kg-hands", "gallery__gallery-36.jpg", 1800, "A kindergarten child shows off paint-covered hands", ["kindergarten", "art"]),
    ("kg-hands-2", "gallery__gallery-38.jpg", 1600, "Finger painting in the kindergarten room", ["kindergarten", "art"]),
    ("kg-jars", "home__mrs-priya-agarwal.jpg", 1800, "Kindergarten children watch a colour experiment", ["kindergarten", "science"]),
    ("kg-experiment", "gallery__gallery-30.jpg", 1800, "A young student pours during a science experiment", ["kindergarten", "science"]),
    ("kg-room", "gallery__gallery-32.jpg", 1800, "The bright kindergarten classroom", ["kindergarten", "campus"]),
    ("kg-smile", "gallery__gallery-45.jpg", 1600, "A kindergarten child laughing outdoors", ["kindergarten"]),
    ("kg-teacher", "home__kindergarden.jpg", 1800, "A teacher leads a kindergarten experiment", ["kindergarten", "science"]),
    ("kg-activity", "learningapproach__celebrations.jpg", 1800, "Activity time in the kindergarten room", ["kindergarten"]),
    ("kg-craft", "extracuricular__music.jpg", 1600, "Craft work at a classroom table", ["kindergarten", "art"]),
    ("kg-lab-wide", "gallery__gallery-10.jpg", 1800, "Kindergarten science day", ["kindergarten", "science"]),
    # academics
    ("class-writing", "curriculum__classes-1-to-5.jpg", 1800, "Primary students writing in class", ["academics"]),
    ("class-seniors", "home__library.jpg", 1800, "Senior students working together at a table", ["academics"]),
    ("lab-chemistry", "home__lab.jpg", 1800, "Students at work in the chemistry lab", ["academics", "labs"]),
    ("library", "home__library-2.jpg", 1800, "The school library shelves", ["academics", "library"]),
    ("library-books", "library__our-library.jpg", 1800, "Books in the school library", ["academics", "library"]),
    ("smartclass", "legacy__smartclass.jpg", 2000, "A lesson in a smart classroom", ["academics", "technology"]),
    ("smartclass-2", "home__smart-class.jpg", 1800, "Students in a smart class", ["academics", "technology"]),
    ("ict", "informationandcommunicationtechnologies__information-and-communication-technologies.jpg", 1600, "A computer lesson", ["academics", "technology"]),
    ("speech", "home__speech.jpg", 1800, "Student leaders address the assembly", ["leadership", "events"]),
    # sports
    ("sport-basketball", "gallery__gallery-6.jpg", 1800, "A basketball player in the yellow house kit", ["sports"]),
    ("sport-dribble", "gallery__gallery-7.jpg", 1800, "Dribbling on the basketball court", ["sports"]),
    ("sport-hurdles", "gallery__gallery-2.webp", 1800, "Clearing the hurdles on sports day", ["sports"]),
    ("sport-longjump", "gallery__gallery-3.webp", 1800, "A long jump on sports day", ["sports"]),
    ("sport-jump", "gallery__gallery-43.jpg", 1600, "A leap during the athletics event", ["sports"]),
    ("sport-yoga", "gallery__our-event-gallery-11.webp", 2000, "Yoga display on the field", ["sports"]),
    ("sport-pyramid", "gallery__our-event-gallery-12.webp", 2400, "A human pyramid in silhouette against the sky", ["sports", "hero"]),
    ("sport-pyramid-2", "gallery__our-event-gallery-13.webp", 2000, "Students build a human pyramid", ["sports"]),
    ("sport-flag", "gallery__our-event-gallery-15.webp", 1800, "A flag drill on the main field", ["sports"]),
    ("sport-football", "home__football.jpg", 1800, "Football on the school field", ["sports"]),
    ("sport-torch", "gallery__gallery-12.webp", 1600, "The sports captain with the torch", ["sports", "events"]),
    ("sport-torchrun", "gallery__gallery-13.webp", 1600, "The torch run opens sports day", ["sports", "events"]),
    ("march-past", "gallery__gallery-11.webp", 2000, "House contingents in the march past", ["sports", "events"]),
    ("march-flags", "gallery__gallery-8.webp", 2000, "House flags lead the march past", ["sports", "events"]),
    ("march-house", "gallery__gallery-10.webp", 1800, "A house banner in the march past", ["events"]),
    # culture
    ("stage-red", "extracuricular__art-and-craft.jpg", 2000, "A folk dance in red on the annual day stage", ["culture"]),
    ("stage-green", "extracuricular__extra-curriculars.jpg", 2000, "A folk performance in green on stage", ["culture"]),
    ("stage-colour", "gallery__gallery-48.jpg", 1800, "A colourful dance performance", ["culture"]),
    ("stage-orange", "gallery__gallery-51.jpg", 1800, "Dancers in orange mid-performance", ["culture"]),
    ("stage-wide", "gallery__gallery-54.jpg", 2000, "The annual day stage", ["culture"]),
    ("stage-glow", "gallery__gallery-55.jpg", 2000, "A performance under coloured lights", ["culture"]),
    ("stage-ensemble", "gallery__gallery-56.jpg", 2000, "The full cast on stage", ["culture"]),
    ("stage-pink", "gallery__gallery-57.jpg", 2000, "A dance in pink on the annual day", ["culture"]),
    ("stage-acro", "gallery__gallery-58.jpg", 1800, "An acrobatic dance formation", ["culture"]),
    ("stage-fire", "home__dance-in-ua.jpg", 2400, "A performance lit by firelight on the annual day stage", ["culture", "hero"]),
    ("stage-farewell", "home__gallery-23.jpg", 2000, "Students dance at the farewell", ["culture"]),
    # awards and ceremonies
    ("award-podium", "gallery__our-event-gallery-19.webp", 1800, "Winners on the sports day podium", ["awards", "sports"]),
    ("award-certificate", "gallery__our-event-gallery-20.webp", 1800, "A student receives a certificate", ["awards"]),
    ("award-row", "gallery__our-event-gallery-3.webp", 2000, "Prize winners with their certificates", ["awards"]),
    ("award-ranking", "home__best-cbse-school-in-dehradun.jpg", 1600, "Receiving the India School Rankings 2025-26 award", ["awards"]),
    ("award-conclave", "home__achieving-excellence-together-3.jpg", 1800, "The Himalayan Education Conclave 2023 awards", ["awards"]),
    ("award-conclave-2", "home__achieving-excellence-together-2.jpg", 1800, "On stage at the Himalayan Education Conclave 2023", ["awards"]),
    ("award-stage", "home__gallery-13.jpg", 1800, "An award presented on stage", ["awards"]),
    ("award-stage-2", "home__gallery-14.jpg", 1800, "A student receives an award on stage", ["awards"]),
    ("award-class", "home__gallery-22.jpg", 2000, "The graduating class with their certificates", ["awards", "farewell"]),
    ("award-class-2", "home__gallery-25.jpg", 2000, "Graduates on stage with certificates", ["awards", "farewell"]),
    ("cbse-certificate", "home__certificate.jpg", 1400, "The CBSE certificate of affiliation", ["awards"]),
    # farewell and student life
    ("farewell-pair", "home__gallery-10.jpg", 1600, "Class 12 students at the farewell", ["farewell"]),
    ("farewell-walk", "home__gallery-19.jpg", 1600, "Walking the farewell ramp", ["farewell"]),
    ("farewell-friends", "home__gallery-4.jpg", 1800, "Friends at the farewell", ["farewell"]),
    ("farewell-arch", "home__gallery-5.jpg", 1600, "Farewell under the balloon arch", ["farewell"]),
    ("student-tie", "day-boarding__day-boarding-3.jpg", 1600, "A student in uniform", ["students", "dayboarding"]),
    ("student-bag", "day-boarding__day-boarding.jpg", 1600, "A student heading home with his bag", ["students", "dayboarding"]),
    ("students-line", "day-boarding__day-boarding-2.jpg", 1800, "Students in uniform", ["students", "dayboarding"]),
    ("students-assembly", "curriculum__curriculum.jpg", 2000, "The whole school at assembly", ["students", "events"]),
    ("guests", "gallery__gallery-14.webp", 1600, "Welcoming guests to the school", ["events"]),
    # leadership (identities follow the old site's captions; confirm with the school)
    ("leader-chairman", "home__our-leadership-2.jpg", 1400, "Mr. Sunit Pal Agarwal, Chairman", ["leadership"]),
    ("leader-director", "home__headmaster.jpg", 1400, "Mrs. Priya Agarwal, Director", ["leadership"]),
    ("leader-principal", "home__principle.jpg", 1400, "Mrs Rashmi Singh, Principal", ["leadership"]),
    ("leader-principal-2", "home__our-leadership.jpg", 1400, "Mrs Rashmi Singh, Principal", ["leadership"]),
    ("leader-headmistress", "humansofua__headmistress.jpg", 1400, "Mrs. Anubha Rawal, Headmistress", ["leadership"]),
    ("leader-coordinator", "humansofua__mrs-rashmi-singh.jpg", 1400, "A member of the school leadership", ["leadership"]),
    # --- round 2: more of the school's photos for image-led cards ---
    ("kg-day", "admissions__kindergarten.jpg", 1800, "Kindergarten children at play", ["kindergarten"]),
    ("class-primary", "curriculum__classes-1-to-5-2.jpg", 1800, "Primary students in class", ["academics"]),
    ("sport-volley", "gallery__gallery-2.jpg", 1600, "A volleyball serve in the hall", ["sports"]),
    ("sport-serve", "gallery__gallery-3.jpg", 1600, "Serving on the court", ["sports"]),
    ("kg-room-2", "gallery__gallery-33.jpg", 1800, "Kindergarten classroom", ["kindergarten"]),
    ("kg-room-3", "gallery__gallery-35.jpg", 1800, "Kindergarten children with their teacher", ["kindergarten"]),
    ("kg-paint", "gallery__gallery-39.jpg", 1600, "A child painting", ["kindergarten", "art"]),
    ("dance-solo", "gallery__gallery-4.jpg", 1600, "A dance performance", ["culture"]),
    ("kg-class-wide", "gallery__gallery-40.jpg", 1800, "The kindergarten room at work", ["kindergarten"]),
    ("sport-play", "gallery__gallery-44.jpg", 1600, "Play on the field", ["sports"]),
    ("stage-white", "gallery__gallery-49.jpg", 1800, "Dancers in white on stage", ["culture"]),
    ("sport-yellow", "gallery__gallery-5.jpg", 1600, "Yellow house in action", ["sports"]),
    ("sport-field-girl", "gallery__gallery-5.webp", 1600, "On the field on sports day", ["sports"]),
    ("stage-spot", "gallery__gallery-50.jpg", 1800, "A solo under the spotlight", ["culture"]),
    ("stage-yellow", "gallery__gallery-52.jpg", 1800, "A dance in yellow", ["culture"]),
    ("stage-yellow-2", "gallery__gallery-53.jpg", 1800, "Dancers in yellow", ["culture"]),
    ("sportsday-tent", "gallery__gallery-6.webp", 1600, "Sports day by the pavilion", ["sports", "events"]),
    ("stage-red-2", "gallery__gallery-60.jpg", 1800, "A dance in red", ["culture"]),
    ("stage-row", "gallery__gallery-62.jpg", 1800, "A line of dancers", ["culture"]),
    ("sport-yoga-2", "gallery__our-event-gallery-10.webp", 1800, "Yoga in white on the field", ["sports"]),
    ("sport-flag-2", "gallery__our-event-gallery-14.webp", 1800, "A flag display on sports day", ["sports"]),
    ("sport-hoop", "gallery__our-event-gallery-16.webp", 1800, "A hoop drill", ["sports"]),
    ("march-past-2", "gallery__our-event-gallery-17.webp", 1800, "The march past", ["sports", "events"]),
    ("sport-hoop-2", "gallery__our-event-gallery-18.webp", 1800, "Hoops on the field", ["sports"]),
    ("band", "gallery__our-event-gallery-2.webp", 1800, "The school band", ["culture", "events"]),
    ("award-handshake", "gallery__our-event-gallery-21.webp", 1600, "A prize presented on sports day", ["awards"]),
    ("sportsday-crowd", "gallery__our-event-gallery-22.webp", 1800, "Families at sports day", ["events"]),
    ("field-dance", "gallery__our-event-gallery-23.webp", 1800, "A dance on the field", ["culture"]),
    ("field-dance-2", "gallery__our-event-gallery-25.webp", 1800, "Performers on the field", ["culture"]),
    ("field-dance-3", "gallery__our-event-gallery-5.webp", 1800, "A field performance", ["culture"]),
    ("field-dance-4", "gallery__our-event-gallery-7.webp", 1800, "Dancers on the field", ["culture"]),
    ("field-dance-5", "gallery__our-event-gallery-9.webp", 1800, "A folk dance on the field", ["culture"]),
    ("award-staff", "gallery__our-event-gallery.webp", 1800, "Guests and staff on sports day", ["events"]),
    ("farewell-stage", "home__gallery-17.jpg", 1600, "On stage at the farewell", ["farewell"]),
    ("farewell-saree", "home__gallery-18.jpg", 1600, "Farewell evening", ["farewell"]),
    ("farewell-award", "home__gallery-21.jpg", 1600, "A farewell award", ["farewell", "awards"]),
    ("farewell-class", "home__gallery-24.jpg", 1800, "Class XII at the farewell", ["farewell"]),
    ("farewell-hall", "home__gallery-3.jpg", 1800, "The hall set for the farewell", ["farewell"]),
    ("dance-practice", "learningapproach__dance-practice.jpg", 1800, "Dance practice", ["culture"]),
    # --- stills from the school's own campus film (1080p) ---
    ("film-campus", "film__campus-blocks.png", 1920, "The academic blocks and covered court on a clear morning", ["campus", "film"]),
    ("film-campus-2", "film__campus-trees.png", 1920, "The school building behind the garden", ["campus", "film"]),
    ("film-lab-teacher", "film__class-teacher.png", 1920, "A teacher guides a student at the microscope", ["academics", "labs", "film"]),
    ("film-drama", "film__dance-class.png", 1920, "A drama class in progress", ["culture", "film"]),
    ("film-kg", "film__kg-curious.png", 1920, "Kindergarten children playing outdoors", ["kindergarten", "film"]),
    ("film-badminton", "film__lab-boys.png", 1920, "Badminton in the corridor", ["sports", "film"]),
    ("film-lab-hands", "film__lab-hands.png", 1920, "Hands at work in the lab", ["academics", "labs", "film"]),
    ("film-lab-beaker", "film__lab-measure.png", 1920, "Measuring in the science lab", ["academics", "labs", "film"]),
    ("film-lab-pour", "film__lab-microscope.png", 1920, "Pouring water in an experiment", ["academics", "labs", "film"]),
    ("film-guitar", "film__music-guitar.png", 1920, "A student plays the guitar", ["culture", "music", "film"]),
    ("film-keys", "film__music-keys.png", 1920, "Hands on the keyboard in music class", ["culture", "music", "film"]),
    ("film-badminton-2", "film__sport-badminton.png", 1920, "A badminton smash", ["sports", "film"]),
    ("film-cricket", "film__sport-cricket.png", 1920, "Cricket on the school field", ["sports", "film"]),
    ("film-header", "film__sport-drill.png", 1920, "A football header", ["sports", "film"]),
    ("film-run", "film__sport-field.png", 1920, "Running across the field", ["sports", "film"]),
    ("film-football", "film__sport-kick.png", 1920, "Football drills between the cones", ["sports", "film"]),
    ("film-play", "film__student-yellow.png", 1920, "Play under the covered court", ["sports", "kindergarten", "film"]),
    # Crops for the image slots in Green Days and Open Book.
    ("d-stage-kindergarten", "gallery__gallery-30.jpg", 1280, "A kindergarten pupil stirring coloured water during an experiment", ["kindergarten", "science"]),
    ("d-stage-primary", "extracuricular__music.jpg", 1280, "Pupils making painted handprints at a classroom table", ["academics", "art"]),
    ("d-stage-middle", "home__smart-class.jpg", 1280, "A teacher leading a lesson in a smart classroom", ["academics", "technology"]),
    ("d-stage-senior", "home__lab.jpg", 1280, "Students working together in the chemistry lab", ["academics", "labs"]),
    ("e-adm-classroom", "gallery__gallery-31.jpg", 1600, "Two children trying a colour experiment with their teacher", ["kindergarten"]),
    ("day-study", "home__library.jpg", 1600, "Students reading their books together at a study table", ["academics", "library"]),
    ("e-day-study", "day-boarding__day-boarding-3.jpg", 1600, "A student with an open book at his desk", ["academics", "day-boarding"]),
]


# Rectangles in oriented source pixels, before downsampling. Keep the paint,
# lab equipment and books in-frame, above the card captions.
CROPS = {
    "d-stage-kindergarten": "4000x5000+0+720",
    "d-stage-primary": "3120x3900+960+20",
    "d-stage-middle": "3200x4000+580+0",
    "d-stage-senior": "3520x4400+400+800",
    "e-adm-classroom": "6000x3000+0+320",
    "day-study": "3600x2700+2400+740",
    "e-day-study": "4000x6000+64+40",
}


def run(args):
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.strip())
    return r.stdout.strip()


def main(keys=()):
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(os.path.dirname(REG), exist_ok=True)
    reg = {}
    if keys:
        unknown = set(keys) - {pick[0] for pick in PICKS}
        if unknown:
            raise SystemExit(f"Unknown media keys: {', '.join(sorted(unknown))}")
        if os.path.exists(REG):
            with open(REG, encoding="utf-8") as fh:
                reg = json.load(fh)
    for key, fname, maxw, alt, tags in PICKS:
        if keys and key not in keys:
            continue
        src = os.path.join(SRC, fname)
        if not os.path.exists(src):
            print("MISSING", key, fname, file=sys.stderr)
            continue
        dst = os.path.join(OUT, key + ".jpg")
        # Masters, not final web files: next/image makes every served size from these. They used to be
        # cut to 1600-2600px at q80, then next/image re-compressed them, so full-bleed photos on Retina
        # screens (and any scroll zoom) came out soft. Keep up to LONG_EDGE of real detail at high
        # quality; `>` never enlarges a small original.
        edge = max(maxw, LONG_EDGE)
        geometry = ["-resize", f"{edge}x{max(edge, TALL_EDGE)}>"]
        if key in CROPS:
            geometry = ["-crop", CROPS[key], "+repage", "-resize", f"{maxw}x>"]
        run(["magick", src, "-auto-orient", "-strip", "-colorspace", "sRGB",
             "-filter", "Lanczos", *geometry, "-unsharp", "0x0.6+0.6+0.01",
             "-sampling-factor", "4:2:0", "-quality", "88", "-interlace", "JPEG", dst])
        w, h = run(["magick", "identify", "-format", "%w %h", dst]).split()
        reg[key] = {"src": f"/media/{key}.jpg", "width": int(w), "height": int(h), "alt": alt, "tags": tags}
        print(f"{key:22s} {w}x{h}")
    with open(REG, "w", encoding="utf-8") as fh:
        json.dump(reg, fh, indent=1)
    print(len(reg), "images ->", REG)


if __name__ == "__main__":
    main(sys.argv[1:])
