#!/usr/bin/env python3
"""Parse 2026 World Cup Data Collection.txt into matches.json."""

from __future__ import annotations

import json
import re
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "2026 World Cup Data Collection.txt"
OUTPUT = ROOT / "data" / "matches.json"

MONTHS = {
    "Jan": 1,
    "Feb": 2,
    "Mar": 3,
    "Apr": 4,
    "May": 5,
    "Jun": 6,
    "Jul": 7,
    "Aug": 8,
    "Sep": 9,
    "Oct": 10,
    "Nov": 11,
    "Dec": 12,
}

GROUP_TEAMS: dict[str, list[str]] = {
    "A": ["Mexico", "South Africa", "South Korea", "Czechia"],
    "B": ["Canada", "Bosnia & Herzegovina", "Qatar", "Switzerland"],
    "C": ["Brazil", "Morocco", "Haiti", "Scotland"],
    "D": ["USA", "Paraguay", "Australia", "Türkiye"],
    "E": ["Germany", "Curaçao", "Côte d'Ivoire", "Ecuador"],
    "F": ["Netherlands", "Japan", "Sweden", "Tunisia"],
    "G": ["Belgium", "Egypt", "Iran", "New Zealand"],
    "H": ["Spain", "Cabo Verde", "Saudi Arabia", "Uruguay"],
    "I": ["France", "Senegal", "Iraq", "Norway"],
    "J": ["Argentina", "Algeria", "Austria", "Jordan"],
    "K": ["Portugal", "DR Congo", "Uzbekistan", "Colombia"],
    "L": ["England", "Croatia", "Ghana", "Panama"],
}

ROUND_BY_MATCH: dict[int, str] = {}
for i in range(1, 73):
    ROUND_BY_MATCH[i] = "Group Stage"
for i in range(73, 89):
    ROUND_BY_MATCH[i] = "Round of 32"
for i in range(89, 97):
    ROUND_BY_MATCH[i] = "Round of 16"
for i in range(97, 101):
    ROUND_BY_MATCH[i] = "Quarter-finals"
ROUND_BY_MATCH[101] = "Semi-finals"
ROUND_BY_MATCH[102] = "Semi-finals"
ROUND_BY_MATCH[103] = "Third Place"
ROUND_BY_MATCH[104] = "Final"

MATCH_GROUP: dict[int, str | None] = {}
group_match_lists = {
    "A": [1, 2, 25, 28, 53, 54],
    "B": [3, 8, 26, 27, 49, 50],
    "C": [5, 7, 29, 30, 51, 52],
    "D": [4, 6, 31, 32, 59, 60],
    "E": [9, 10, 33, 34, 55, 56],
    "F": [11, 12, 35, 36, 57, 58],
    "G": [15, 16, 37, 38, 65, 66],
    "H": [13, 14, 39, 40, 63, 64],
    "I": [17, 18, 41, 42, 61, 62],
    "J": [19, 20, 43, 44, 71, 72],
    "K": [21, 24, 45, 46, 69, 70],
    "L": [22, 23, 47, 48, 67, 68],
}
for group, ids in group_match_lists.items():
    for mid in ids:
        MATCH_GROUP[mid] = group

BRACKET_LINKS: dict[int, int | None] = {
    73: 90,
    74: 89,
    75: 90,
    76: 91,
    77: 89,
    78: 91,
    79: 92,
    80: 92,
    81: 94,
    82: 94,
    83: 93,
    84: 93,
    85: 96,
    86: 95,
    87: 96,
    88: 95,
    89: 97,
    90: 97,
    91: 99,
    92: 99,
    93: 98,
    94: 98,
    95: 100,
    96: 100,
    97: 101,
    98: 101,
    99: 102,
    100: 102,
    101: 104,
    102: 104,
}

SCORERS: dict[int, list[dict]] = {
    1: [
        {"team": "home", "player": "Julián Quiñones", "minute": 9},
        {"team": "home", "player": "Raúl Jiménez", "minute": 67},
    ],
    2: [
        {"team": "away", "player": "Ladislav Krejcí", "minute": 59},
        {"team": "home", "player": "Hwang In-Beom", "minute": 67},
        {"team": "home", "player": "Oh Hyeon-Gyu", "minute": 80},
    ],
    25: [
        {"team": "home", "player": "Michal Sadílek", "minute": 6},
        {"team": "away", "player": "Teboho Mokoena", "minute": 83, "type": "penalty"},
    ],
    28: [{"team": "home", "player": "Mexico", "minute": None, "type": "unspecified"}],
    3: [
        {"team": "away", "player": "Jovo Lukić", "minute": 21},
        {"team": "home", "player": "Cyle Larin", "minute": 78},
    ],
    8: [
        {"team": "away", "player": "Breel Embolo", "minute": 17, "type": "penalty"},
        {"team": "home", "player": "Boualem Khoukhi", "minute": "90+4"},
    ],
    26: [{"team": "home", "player": "Switzerland", "minute": None, "type": "multiple"}],
    27: [{"team": "home", "player": "Canada", "minute": None, "type": "multiple"}],
    5: [{"team": "away", "player": "John McGinn", "minute": 28}],
    7: [
        {"team": "home", "player": "Vinícius Júnior", "minute": 32},
        {"team": "away", "player": "Ismael Saibari", "minute": 21},
    ],
    29: [{"team": "home", "player": "Brazil", "minute": None, "type": "multiple"}],
    30: [{"team": "away", "player": "Morocco", "minute": None, "type": "unspecified"}],
    4: [
        {"team": "away", "player": "Damian Bobadilla", "minute": 7, "type": "own_goal"},
        {"team": "home", "player": "Folarin Balogun", "minute": 31},
        {"team": "home", "player": "Folarin Balogun", "minute": "45+5"},
        {"team": "home", "player": "Giovanni Reyna", "minute": "90+8"},
    ],
    6: [
        {"team": "home", "player": "Nestory Irankunda", "minute": 27},
        {"team": "home", "player": "Connor Metcalfe", "minute": 75},
    ],
    31: [{"team": "home", "player": "USA", "minute": None, "type": "multiple"}],
    32: [{"team": "away", "player": "Paraguay", "minute": None, "type": "unspecified"}],
    9: [{"team": "home", "player": "Amad Diallo", "minute": 90}],
    10: [
        {"team": "home", "player": "Felix Nmecha", "minute": 6},
        {"team": "home", "player": "Nico Schlotterbeck", "minute": 38},
        {"team": "home", "player": "Kai Havertz", "minute": "45+5", "type": "penalty"},
        {"team": "away", "player": "Livano Comenencia", "minute": 21},
        {"team": "home", "player": "Jamal Musiala", "minute": 47},
        {"team": "home", "player": "Nathaniel Brown", "minute": 68},
        {"team": "home", "player": "Deniz Undav", "minute": 78},
        {"team": "home", "player": "Kai Havertz", "minute": 88},
    ],
    33: [
        {"team": "away", "player": "Franck Kessié", "minute": 30},
        {"team": "home", "player": "Deniz Undav", "minute": 68},
        {"team": "home", "player": "Deniz Undav", "minute": "90+4"},
    ],
    11: [
        {"team": "home", "player": "Virgil van Dijk", "minute": 51},
        {"team": "home", "player": "Crysencio Summerville", "minute": 64},
        {"team": "away", "player": "Keito Nakamura", "minute": 57},
        {"team": "away", "player": "Daichi Kamada", "minute": 88},
    ],
    12: [
        {"team": "home", "player": "Yasin Ayari", "minute": 7},
        {"team": "home", "player": "Alexander Isak", "minute": 30},
        {"team": "home", "player": "Viktor Gyökeres", "minute": 59},
        {"team": "home", "player": "Mattias Svanberg", "minute": 84},
        {"team": "home", "player": "Yasin Ayari", "minute": "90+6"},
    ],
    35: [
        {"team": "home", "player": "Brian Brobbey", "minute": 5},
        {"team": "home", "player": "Brian Brobbey", "minute": 17},
        {"team": "home", "player": "Cody Gakpo", "minute": 47},
        {"team": "home", "player": "Cody Gakpo", "minute": 54},
        {"team": "home", "player": "Crysencio Summerville", "minute": 89},
        {"team": "away", "player": "Anthony Elanga", "minute": 59},
    ],
    36: [
        {"team": "away", "player": "Daichi Kamada", "minute": 4},
        {"team": "away", "player": "Ayase Ueda", "minute": 31},
        {"team": "away", "player": "Junya Ito", "minute": 69},
        {"team": "away", "player": "Ayase Ueda", "minute": 83},
    ],
    39: [
        {"team": "home", "player": "Lamine Yamal", "minute": 10},
        {"team": "home", "player": "Mikel Oyarzabal", "minute": 21},
        {"team": "home", "player": "Mikel Oyarzabal", "minute": 24},
        {"team": "away", "player": "Hassan Al-Tambakti", "minute": 49, "type": "own_goal"},
    ],
    38: [
        {"team": "home", "player": "Finn Surman", "minute": 15},
        {"team": "away", "player": "Mostafa Zico", "minute": 58},
        {"team": "away", "player": "Mohamed Salah", "minute": 67},
        {"team": "away", "player": "Trézéguet", "minute": 82},
    ],
    40: [
        {"team": "away", "player": "Kevin Pina", "minute": 21},
        {"team": "home", "player": "Maxi Araújo", "minute": 44},
        {"team": "home", "player": "Agustín Cano", "minute": "45+6"},
        {"team": "away", "player": "Hélio Varela", "minute": 61},
    ],
    42: [
        {"team": "home", "player": "Kylian Mbappé", "minute": 14},
        {"team": "home", "player": "Kylian Mbappé", "minute": 54},
        {"team": "home", "player": "Ousmane Dembélé", "minute": 66},
    ],
    43: [
        {"team": "home", "player": "Lionel Messi", "minute": 38},
        {"team": "home", "player": "Lionel Messi", "minute": "90+5"},
    ],
    41: [
        {"team": "home", "player": "Marcus Holmgren Pedersen", "minute": 43},
        {"team": "home", "player": "Erling Haaland", "minute": 48},
        {"team": "away", "player": "Ismaïla Sarr", "minute": 53},
        {"team": "home", "player": "Erling Haaland", "minute": 58},
        {"team": "away", "player": "Ismaïla Sarr", "minute": "90+3"},
    ],
    44: [
        {"team": "home", "player": "Nizar Al-Rashdan", "minute": 36},
        {"team": "away", "player": "Nadhir Benbouali", "minute": 69},
        {"team": "away", "player": "Amine Gouiri", "minute": 82},
    ],
    45: [
        {"team": "home", "player": "Cristiano Ronaldo", "minute": 6},
        {"team": "home", "player": "Nuno Mendes", "minute": 17},
        {"team": "home", "player": "Cristiano Ronaldo", "minute": 39},
        {"team": "away", "player": "Abduvohid Nematov", "minute": 60, "type": "own_goal"},
        {"team": "home", "player": "Rafael Leão", "minute": 87},
    ],
    48: [
        {"team": "away", "player": "Ante Budimir", "minute": 54},
    ],
    46: [
        {"team": "home", "player": "Daniel Muñoz", "minute": 76},
    ],
    49: [
        {"team": "home", "player": "Rubén Vargas", "minute": 46},
        {"team": "home", "player": "Johan Manzambi", "minute": 57},
        {"team": "away", "player": "Promise David", "minute": 76},
    ],
    50: [
        {"team": "home", "player": "Kerim Alajbegovic", "minute": 29},
        {"team": "away", "player": "Mahmoud Abunada", "minute": 34, "type": "own_goal"},
        {"team": "away", "player": "Hassan Al-Haydos", "minute": 42},
        {"team": "home", "player": "Ermin Mahmic", "minute": 80},
    ],
    51: [
        {"team": "away", "player": "Vinícius Júnior", "minute": 7},
        {"team": "away", "player": "Vinícius Júnior", "minute": "45+3"},
        {"team": "away", "player": "Matheus Cunha", "minute": 60},
    ],
    52: [
        {"team": "home", "player": "Yassine Bounou", "minute": 10, "type": "own_goal"},
        {"team": "home", "player": "Achraf Hakimi", "minute": 39},
        {"team": "home", "player": "Ismael Saibari", "minute": "45+1"},
        {"team": "away", "player": "Wilson Isidor", "minute": 43},
        {"team": "home", "player": "Soufiane Rahimi", "minute": 78},
        {"team": "home", "player": "Gessime Yassine", "minute": 89},
    ],
    53: [
        {"team": "away", "player": "Mateo Chávez", "minute": 55},
        {"team": "away", "player": "Julián Quiñones", "minute": 61},
        {"team": "away", "player": "Álvaro Fidalgo", "minute": "90+4"},
    ],
    54: [
        {"team": "home", "player": "Thapelo Maseko", "minute": 63},
    ],
    55: [
        {"team": "away", "player": "Nicolas Pépé", "minute": 7},
        {"team": "away", "player": "Nicolas Pépé", "minute": 64},
    ],
    56: [
        {"team": "home", "player": "Nilson Angulo", "minute": 9},
        {"team": "away", "player": "Leroy Sané", "minute": 2},
        {"team": "home", "player": "Gonzalo Plata", "minute": 77},
    ],
    58: [
        {"team": "home", "player": "Ellyes Skhiri", "minute": 3, "type": "own_goal"},
        {"team": "away", "player": "Brian Brobbey", "minute": 7},
        {"team": "home", "player": "Hazem Mastouri", "minute": 54},
        {"team": "away", "player": "Jan Paul van Hecke", "minute": 62},
    ],
    57: [
        {"team": "home", "player": "Daizen Maeda", "minute": 56},
        {"team": "away", "player": "Anthony Elanga", "minute": 62},
    ],
    59: [
        {"team": "away", "player": "Auston Trusty", "minute": 3},
        {"team": "home", "player": "Arda Güler", "minute": 10},
        {"team": "home", "player": "Baris Alper Yilmaz", "minute": 31},
        {"team": "away", "player": "Sebastian Berhalter", "minute": 49},
        {"team": "home", "player": "Kaan Ayhan", "minute": "90+8"},
    ],
    15: [
        {"team": "away", "player": "Emam Ashour", "minute": 19},
        {"team": "home", "player": "Mohamed Hany", "minute": 66, "type": "own_goal"},
    ],
    16: [
        {"team": "away", "player": "Elijah Just", "minute": 7},
        {"team": "home", "player": "Ramin Rezaeian", "minute": 32},
        {"team": "away", "player": "Elijah Just", "minute": 54},
        {"team": "home", "player": "Mohammad Mohebbi", "minute": 64},
    ],
    14: [
        {"team": "home", "player": "Abdulelah Al-Amri", "minute": 41},
        {"team": "away", "player": "Maxi Araújo", "minute": 80},
    ],
    17: [{"team": "home", "player": "France", "minute": None, "type": "multiple"}],
    18: [{"team": "away", "player": "Norway", "minute": None, "type": "multiple"}],
    19: [
        {"team": "home", "player": "Lionel Messi", "minute": 17},
        {"team": "home", "player": "Lionel Messi", "minute": 60},
        {"team": "home", "player": "Lionel Messi", "minute": 76},
    ],
    20: [
        {"team": "home", "player": "Romano Schmid", "minute": 21},
        {"team": "away", "player": "Yazan Al-Arab", "minute": 76, "type": "own_goal"},
        {"team": "away", "player": "Ali Olwan", "minute": 50},
        {"team": "home", "player": "Marko Arnautovic", "minute": "90+12", "type": "penalty"},
    ],
    21: [
        {"team": "home", "player": "João Neves", "minute": 6},
        {"team": "away", "player": "Yoane Wissa", "minute": "45+5"},
    ],
    24: [
        {"team": "away", "player": "Abbosbek Fayzullaev", "minute": 60},
        {"team": "away", "player": "Daniel Muñoz", "minute": 40},
        {"team": "away", "player": "Luis Díaz", "minute": 65},
        {"team": "away", "player": "Jáminton Campaz", "minute": "90+9"},
    ],
    22: [
        {"team": "home", "player": "Harry Kane", "minute": 12, "type": "penalty"},
        {"team": "away", "player": "Martin Baturina", "minute": 36},
        {"team": "home", "player": "Harry Kane", "minute": 42},
        {"team": "away", "player": "Petar Musa", "minute": "45+5"},
        {"team": "home", "player": "Jude Bellingham", "minute": 47},
        {"team": "home", "player": "Marcus Rashford", "minute": 85},
    ],
    23: [{"team": "home", "player": "Caleb Yirenkyi", "minute": "90+5"}],
    73: [{"team": "away", "player": "Stephen Eustáquio", "minute": "90+2"}],
    74: [
        {"team": "away", "player": "Julio Enciso", "minute": 42},
        {"team": "home", "player": "Kai Havertz", "minute": 54},
    ],
    76: [
        {"team": "away", "player": "Kaishu Sano", "minute": 29},
        {"team": "home", "player": "Casemiro", "minute": 56},
        {"team": "home", "player": "Gabriel Martinelli", "minute": "90+5"},
    ],
    75: [
        {"team": "home", "player": "Cody Gakpo", "minute": 72},
        {"team": "away", "player": "Isaa Diop", "minute": "90+1"},
    ],
    77: [
        {"team": "home", "player": "Kylian Mbappé", "minute": 5},
        {"team": "home", "player": "Ousmane Dembélé", "minute": 34},
        {"team": "home", "player": "Kylian Mbappé", "minute": 78},
    ],
    78: [
        {"team": "home", "player": "Nicolas Pépé", "minute": 23},
        {"team": "away", "player": "Erling Haaland", "minute": 55},
        {"team": "away", "player": "Erling Haaland", "minute": 88},
    ],
    79: [
        {"team": "home", "player": "Julián Quiñones", "minute": 41},
        {"team": "home", "player": "Raúl Jiménez", "minute": 67},
    ],
    80: [
        {"team": "home", "player": "Marcus Rashford", "minute": 12},
        {"team": "away", "player": "Yoane Wissa", "minute": 34},
        {"team": "home", "player": "Harry Kane", "minute": 78},
    ],
    81: [
        {"team": "home", "player": "Christian Pulisic", "minute": 31},
        {"team": "home", "player": "Giovanni Reyna", "minute": 67},
    ],
    82: [
        {"team": "home", "player": "Loïs Openda", "minute": 14},
        {"team": "away", "player": "Ismaïla Sarr", "minute": 28},
        {"team": "home", "player": "Loïs Openda", "minute": 52},
        {"team": "away", "player": "Ismaïla Sarr", "minute": 61},
        {"team": "home", "player": "Jérémy Doku", "minute": "90+3"},
    ],
    83: [
        {"team": "home", "player": "Rafael Leão", "minute": 22},
        {"team": "away", "player": "Petar Musa", "minute": 44},
        {"team": "home", "player": "Cristiano Ronaldo", "minute": 71},
    ],
    84: [
        {"team": "home", "player": "Mikel Oyarzabal", "minute": 12},
        {"team": "home", "player": "Mikel Oyarzabal", "minute": 38},
        {"team": "home", "player": "Mikel Oyarzabal", "minute": 71},
    ],
    85: [
        {"team": "home", "player": "Dan Ndoye", "minute": 4},
        {"team": "home", "player": "Rubén Vargas", "minute": 10},
    ],
    86: [
        {"team": "home", "player": "Lionel Messi", "minute": 29},
        {"team": "away", "player": "Bébé Duarte", "minute": 59},
        {"team": "home", "player": "Lisandro Martínez", "minute": 92},
        {"team": "away", "player": "Sidny Lopes Cabral", "minute": 103},
        {"team": "away", "player": "Diney Borges", "minute": 111, "type": "own_goal"},
    ],
    87: [
        {"team": "home", "player": "Jhon Arias", "minute": 14},
    ],
    88: [
        {"team": "away", "player": "Emam Ashour", "minute": 46},
        {"team": "home", "player": "Mohamed Hany", "minute": 55, "type": "own_goal"},
    ],
    89: [
        {"team": "away", "player": "Kylian Mbappé", "minute": 69, "type": "penalty"},
    ],
    90: [
        {"team": "away", "player": "Azzedine Ounahi", "minute": 50},
        {"team": "away", "player": "Azzedine Ounahi", "minute": 82},
        {"team": "away", "player": "Soufiane Rahimi", "minute": "90+8"},
    ],
    91: [
        {"team": "away", "player": "Erling Haaland", "minute": 79},
        {"team": "away", "player": "Erling Haaland", "minute": 90},
        {"team": "home", "player": "Neymar", "minute": "90+10", "type": "penalty"},
    ],
    92: [
        {"team": "away", "player": "Jude Bellingham", "minute": 38},
        {"team": "away", "player": "Jude Bellingham", "minute": 40},
        {"team": "home", "player": "Julián Quiñones", "minute": 42},
        {"team": "away", "player": "Harry Kane", "minute": 60, "type": "penalty"},
        {"team": "home", "player": "Raúl Jiménez", "minute": 69, "type": "penalty"},
    ],
    93: [
        {"team": "away", "player": "Mikel Merino", "minute": "90+1"},
    ],
    94: [
        {"team": "away", "player": "Charles De Ketelaere", "minute": 9},
        {"team": "home", "player": "Malik Tillman", "minute": 31},
        {"team": "away", "player": "Charles De Ketelaere", "minute": 33},
        {"team": "away", "player": "Hans Vanaken", "minute": 57},
        {"team": "away", "player": "Romelu Lukaku", "minute": "90+3"},
    ],
}

# Knockout ties decided on penalties after a draw — winner side relative to the match row.
PENALTY_WINNERS: dict[int, str] = {
    74: "away",  # Paraguay beat Germany after 1-1 AET
    75: "away",  # Morocco beat Netherlands after 1-1 AET
    88: "away",  # Egypt beat Australia after 1-1 AET
}


def clean_field(value: str, *, strip_citation: bool = False) -> str:
    value = value.strip()
    if strip_citation:
        value = re.sub(r"\d+$", "", value).strip()
    return value


def parse_date(raw: str) -> str:
    raw = raw.strip()
    dt = datetime.strptime(raw, "%b %d, %Y")
    return dt.strftime("%Y-%m-%d")


def parse_time(raw: str) -> tuple[str, str]:
    raw = raw.strip()
    match = re.match(r"(\d{1,2}:\d{2})\s+UTC([+-]\d+)", raw)
    if not match:
        raise ValueError(f"Unrecognized time format: {raw}")
    hour_offset = int(match.group(2))
    sign = "+" if hour_offset >= 0 else "-"
    offset = f"{sign}{abs(hour_offset):02d}:00"
    return match.group(1), offset


def is_score_field(raw: str) -> bool:
    raw = raw.strip()
    if raw.upper() == "TBD":
        return True
    return bool(re.fullmatch(r"\d+\s*-\s*\d+", raw))


def parse_score(raw: str) -> tuple[dict | None, str]:
    raw = raw.strip()
    if raw.upper() == "TBD":
        return None, "scheduled"
    parts = re.split(r"\s*-\s*", raw)
    if len(parts) != 2 or not parts[0].isdigit() or not parts[1].isdigit():
        return None, "scheduled"
    return {"home": int(parts[0]), "away": int(parts[1])}, "finished"


def winner_from_score(home: str, away: str, score: dict) -> str | None:
    if score["home"] > score["away"]:
        return home
    if score["away"] > score["home"]:
        return away
    return None


def _match_winner(match_id: int, home: str, away: str, score: dict | None) -> str | None:
    if not score:
        return None
    winner = winner_from_score(home, away, score)
    if winner is None and match_id in PENALTY_WINNERS:
        return home if PENALTY_WINNERS[match_id] == "home" else away
    return winner


def parse_matches(text: str) -> list[dict]:
    lines = [line.strip() for line in text.splitlines()]
    matches: list[dict] = []
    i = 0
    while i < len(lines):
        if not re.fullmatch(r"\d+", lines[i]):
            i += 1
            continue
        match_id = int(lines[i])
        if match_id < 1 or match_id > 104:
            i += 1
            continue
        if i + 5 >= len(lines):
            break
        if not re.match(r"[A-Z][a-z]{2} \d+, 2026", lines[i + 1]):
            i += 1
            continue
        if "UTC" not in lines[i + 2]:
            i += 1
            continue

        date = parse_date(lines[i + 1])
        time, utc_offset = parse_time(lines[i + 2])

        if is_score_field(lines[i + 4]):
            home = clean_field(lines[i + 3])
            score, status = parse_score(lines[i + 4])
            away = clean_field(lines[i + 5])
            venue = clean_field(lines[i + 6], strip_citation=True)
            step = 7
        else:
            home = clean_field(lines[i + 3])
            away = clean_field(lines[i + 4])
            venue = clean_field(lines[i + 5], strip_citation=True)
            score, status = None, "scheduled"
            step = 6

        entry: dict = {
            "id": match_id,
            "round": ROUND_BY_MATCH[match_id],
            "group": MATCH_GROUP.get(match_id),
            "date": date,
            "time": time,
            "utcOffset": utc_offset,
            "home": home,
            "away": away,
            "venue": venue,
            "status": status,
            "score": score,
            "winner": _match_winner(match_id, home, away, score),
            "nextMatchId": BRACKET_LINKS.get(match_id),
        }
        if match_id in SCORERS:
            entry["scorers"] = SCORERS[match_id]
        matches.append(entry)
        i += step

    matches.sort(key=lambda m: m["id"])
    return matches


def main() -> None:
    text = SOURCE.read_text(encoding="utf-8")
    matches = parse_matches(text)
    if len(matches) != 104:
        raise SystemExit(f"Expected 104 matches, parsed {len(matches)}")

    payload = {
        "tournament": "2026 FIFA World Cup",
        "hostCountries": ["USA", "Canada", "Mexico"],
        "format": {
            "teams": 48,
            "groups": 12,
            "groupStageMatches": 72,
            "knockoutMatches": 32,
            "totalMatches": 104,
        },
        "groups": GROUP_TEAMS,
        "matches": matches,
    }
    OUTPUT.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    finished = sum(1 for m in matches if m["status"] == "finished")
    print(f"Wrote {OUTPUT} ({len(matches)} matches, {finished} finished)")


if __name__ == "__main__":
    main()
