#!/usr/bin/env python3
"""Curated display names for prominent players + clean team codes."""
import json, re
from pathlib import Path

OUT = Path("/root/cricket/app/src/data")

# Cricsheet scorecard short name -> conventional display name
FULL_NAMES = {
    "V Kohli": "Virat Kohli", "RG Sharma": "Rohit Sharma", "KC Sangakkara": "Kumar Sangakkara",
    "AB de Villiers": "AB de Villiers", "MS Dhoni": "MS Dhoni", "AN Cook": "Alastair Cook",
    "Babar Azam": "Babar Azam", "Shakib Al Hasan": "Shakib Al Hasan",
    "Mushfiqur Rahim": "Mushfiqur Rahim", "Tamim Iqbal": "Tamim Iqbal",
    "DA Warner": "David Warner", "HM Amla": "Hashim Amla", "LRPL Taylor": "Ross Taylor",
    "DPMD Jayawardene": "Mahela Jayawardene", "JE Root": "Joe Root", "KS Williamson": "Kane Williamson",
    "SPD Smith": "Steve Smith", "DA Miller": "David Miller", "Q de Kock": "Quinton de Kock",
    "JC Buttler": "Jos Buttler", "BA Stokes": "Ben Stokes", "SCJ Broad": "Stuart Broad",
    "JM Anderson": "James Anderson", "R Ashwin": "Ravichandran Ashwin", "RA Jadeja": "Ravindra Jadeja",
    "MA Starc": "Mitchell Starc", "TG Southee": "Tim Southee", "TA Boult": "Trent Boult",
    "K Rabada": "Kagiso Rabada", "PJ Cummins": "Pat Cummins", "JR Hazlewood": "Josh Hazlewood",
    "Mohammed Shami": "Mohammed Shami", "JJ Bumrah": "Jasprit Bumrah", "YS Chahal": "Yuzvendra Chahal",
    "KL Rahul": "KL Rahul", "SS Iyer": "Shreyas Iyer", "RR Pant": "Rishabh Pant",
    "HH Pandya": "Hardik Pandya", "V Sehwag": "Virender Sehwag", "SR Tendulkar": "Sachin Tendulkar",
    "R Dravid": "Rahul Dravid", "SC Ganguly": "Sourav Ganguly", "Yuvraj Singh": "Yuvraj Singh",
    "SK Raina": "Suresh Raina", "G Gambhir": "Gautam Gambhir", "Z Khan": "Zaheer Khan",
    "Harbhajan Singh": "Harbhajan Singh", "A Kumble": "Anil Kumble", "J Srinath": "Javagal Srinath",
    "CH Gayle": "Chris Gayle", "DJ Bravo": "Dwayne Bravo", "KA Pollard": "Kieron Pollard",
    "MN Samuels": "Marlon Samuels", "S Chanderpaul": "Shivnarine Chanderpaul",
    "RT Ponting": "Ricky Ponting", "ML Hayden": "Matthew Hayden", "AC Gilchrist": "Adam Gilchrist",
    "GD McGrath": "Glenn McGrath", "SK Warne": "Shane Warne", "ME Waugh": "Mark Waugh",
    "SR Waugh": "Steve Waugh", "JL Langer": "Justin Langer", "DR Martyn": "Damien Martyn",
    "MJ Clarke": "Michael Clarke", "SM Katich": "Simon Katich", "BJ Haddin": "Brad Haddin",
    "MG Johnson": "Mitchell Johnson", "B Lee": "Brett Lee", "NW Bracken": "Nathan Bracken",
    "KP Pietersen": "Kevin Pietersen", "AJ Strauss": "Andrew Strauss", "IR Bell": "Ian Bell",
    "PD Collingwood": "Paul Collingwood", "A Flintoff": "Andrew Flintoff", "SJ Harmison": "Steve Harmison",
    "JM Bairstow": "Jonny Bairstow", "EJG Morgan": "Eoin Morgan", "AD Hales": "Alex Hales",
    "JJ Roy": "Jason Roy", "MM Ali": "Moeen Ali", "CR Woakes": "Chris Woakes",
    "MA Wood": "Mark Wood", "AU Rashid": "Adil Rashid", "DJ Malan": "Dawid Malan",
    "LR Butt": "Liam Butt", "RS Bopara": "Ravi Bopara", "TT Bresnan": "Tim Bresnan",
    "GC Smith": "Graeme Smith", "JH Kallis": "Jacques Kallis", "HH Gibbs": "Herschelle Gibbs",
    "MV Boucher": "Mark Boucher", "M Ntini": "Makhaya Ntini", "DW Steyn": "Dale Steyn",
    "M Morkel": "Morne Morkel", "VD Philander": "Vernon Philander", "F du Plessis": "Faf du Plessis",
    "HE van der Dussen": "Rassie van der Dussen", "T Bavuma": "Temba Bavuma",
    "KC Brathwaite": "Kraigg Brathwaite", "DM Bravo": "Darren Bravo", "SD Hope": "Shai Hope",
    "JN Mohammed": "Jason Mohammed", "AS Joseph": "Alzarri Joseph", "SS Cottrell": "Sheldon Cottrell",
    "Mohammad Nabi": "Mohammad Nabi", "Rashid Khan": "Rashid Khan", "Mohammad Shahzad": "Mohammad Shahzad",
    "Asghar Afghan": "Asghar Afghan", "Najibullah Zadran": "Najibullah Zadran",
    "PR Stirling": "Paul Stirling", "KJ O'Brien": "Kevin O'Brien", "GC Wilson": "Gary Wilson",
    "A Balbirnie": "Andrew Balbirnie", "TJ Murtagh": "Tim Murtagh",
    "WTS Porterfield": "William Porterfield", "EC Joyce": "Ed Joyce",
    "Sikandar Raza": "Sikandar Raza", "SC Williams": "Sean Williams", "BRM Taylor": "Brendan Taylor",
    "H Masakadza": "Hamilton Masakadza", "TL Chatara": "Tendai Chatara",
    "MDKJ Perera": "Kusal Perera", "BKG Mendis": "Kusal Mendis", "LD Chandimal": "Dinesh Chandimal",
    "AD Mathews": "Angelo Mathews", "NLTC Perera": "Thisara Perera", "SL Malinga": "Lasith Malinga",
    "L Ngidi": "Lungi Ngidi",
}

# Codes for nations whose short-name heuristic produced 1-2 letters
CODES = {
    "Nepal": "NEP", "Namibia": "NAM", "Oman": "OMA", "United States of America": "USA",
    "United Arab Emirates": "UAE", "Papua New Guinea": "PNG", "Hong Kong": "HKG",
    "Netherlands": "NED", "Scotland": "SCO", "Canada": "CAN", "Kenya": "KEN",
    "Uganda": "UGA", "Singapore": "SGP", "Malaysia": "MAS", "Bermuda": "BER",
    "Bahamas": "BAH", "Qatar": "QAT", "Kuwait": "KUW", "Saudi Arabia": "SAU",
    "Bahrain": "BHR", "Maldives": "MDV", "Thailand": "THA", "Japan": "JPN",
    "China": "CHN", "Philippines": "PHI", "Indonesia": "INA", "Vanuatu": "VAN",
    "Fiji": "FIJ", "Samoa": "SAM", "Tanzania": "TAN", "Rwanda": "RWA",
    "Nigeria": "NGA", "Ghana": "GHA", "Botswana": "BOT", "Malawi": "MWI",
    "Mozambique": "MOZ", "Argentina": "ARG", "Brazil": "BRA", "Chile": "CHI",
    "Peru": "PER", "Mexico": "MEX", "Suriname": "SUR", "Cayman Islands": "CAY",
    "Panama": "PAN", "Austria": "AUT", "Belgium": "BEL", "France": "FRA",
    "Spain": "ESP", "Portugal": "POR", "Norway": "NOR", "Sweden": "SWE",
    "Finland": "FIN", "Estonia": "EST", "Luxembourg": "LUX", "Malta": "MLT",
    "Cyprus": "CYP", "Greece": "GRE", "Turkey": "TUR", "Israel": "ISR",
    "Bulgaria": "BUL", "Romania": "ROU", "Hungary": "HUN", "Czechia": "CZE",
    "Poland": "POL", "Croatia": "CRO", "Serbia": "SRB", "Slovenia": "SLO",
    "Denmark": "DEN", "Germany": "GER", "Italy": "ITA", "Jersey": "JER",
    "Guernsey": "GUE", "Costa Rica": "CRC", "Falkland Islands": "FLK",
    "Gibraltar": "GIB", "Isle of Man": "IOM", "Israel ": "ISR",
    "ICC World XI": "WXI", "Asia XI": "ASX", "Africa XI": "AFX",
    "West Indies": "WI", "England": "ENG", "Scotland ": "SCO",
}


def main():
    # ---- players: apply display names
    pl = json.load(open(OUT / "players.json"))
    renamed = 0
    for p in pl:
        full = FULL_NAMES.get(p["fullname"])
        if full:
            p["shortname"] = p["fullname"]
            p["fullname"] = full
            parts = full.split()
            p["firstname"] = parts[0]
            p["lastname"] = " ".join(parts[1:])
            p["_canonical_id"] = "player:" + re.sub(r"[^a-z0-9]+", "-", full.lower()).strip("-")
            renamed += 1
    (OUT / "players.json").write_text(json.dumps(pl, separators=(",", ":")))
    print("players renamed:", renamed, "/", len(pl))

    # ---- teams: fix 1-2 letter codes
    tm = json.load(open(OUT / "teams.json"))
    fixed = 0
    for t in tm:
        if t["name"] in CODES:
            t["code"] = CODES[t["name"]]
            fixed += 1
        elif len(t["code"]) < 3 and t.get("national_team"):
            t["code"] = t["name"][:3].upper()
            fixed += 1
    (OUT / "teams.json").write_text(json.dumps(tm, separators=(",", ":")))
    print("team codes fixed:", fixed, "/", len(tm))


if __name__ == "__main__":
    main()
