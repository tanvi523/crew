from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from dotenv import load_dotenv
from supabase import create_client, Client

import os
import re
from pathlib import Path


# =========================================================
# LOAD ENVIRONMENT VARIABLES
# =========================================================

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")


# =========================================================
# SUPABASE CONNECTION
# =========================================================

supabase: Client | None = None

if SUPABASE_URL and SUPABASE_KEY:
    try:
        supabase = create_client(
            SUPABASE_URL,
            SUPABASE_KEY
        )
        print("Supabase connected")
    except Exception as e:
        print("Supabase connection failed:", e)
else:
    print("Supabase environment variables not found")


# =========================================================
# FASTAPI APP
# =========================================================

app = FastAPI(
    title="CrewConnect API"
)


# =========================================================
# CORS
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# FRONTEND FOLDER
# =========================================================

BASE_DIR = Path(__file__).resolve().parent.parent

FRONTEND_DIR = BASE_DIR / "frontend"


# =========================================================
# HEALTH CHECK
# =========================================================

@app.get("/api/health")
def health():

    return {
        "success": True,
        "message": "CrewConnect API running",
        "supabase_connected": supabase is not None
    }


# =========================================================
# DASHBOARD
# =========================================================

@app.get("/api/dashboard")
def dashboard():

    crew_count = 0

    if supabase:

        try:

            result = (
                supabase
                .table("crew")
                .select("*")
                .execute()
            )

            crew_count = len(
                result.data or []
            )

        except Exception as e:

            print(
                "Dashboard database error:",
                e
            )


    return {

        "active_events": 3,

        "confirmed_crew": crew_count,

        "pending_responses": 5,

        "budget_utilization": 78

    }


# =========================================================
# GET CREW FROM SUPABASE
# =========================================================

@app.get("/api/crew")
def get_crew():

    if not supabase:

        return []


    try:

        result = (
            supabase
            .table("crew")
            .select("*")
            .execute()
        )

        return result.data or []


    except Exception as e:

        print(
            "Crew database error:",
            e
        )

        return []


# =========================================================
# NORMALIZE ROLE
# =========================================================

def normalize_role(role):

    if not role:
        return ""

    role = str(
        role
    ).strip().lower()


    role_map = {

        "emcee / anchor": "emcee",

        "emcee": "emcee",

        "anchor": "emcee",

        "host": "emcee",

        "caterer": "catering",

        "catering": "catering",

        "photography": "photographer",

        "photographer": "photographer",

        "photo": "photographer",

        "videography": "videographer",

        "videographer": "videographer",

        "video": "videographer",

        "sound": "sound engineer",

        "sound engineer": "sound engineer",

        "security": "security",

        "decorator": "decorator",

        "electrician": "electrician",

        "cleaner": "cleaning crew",

        "cleaning crew": "cleaning crew",

        "usher": "usher"

    }


    return role_map.get(
        role,
        role
    )


# =========================================================
# GET MAXIMUM RATE
# =========================================================

def get_max_rate(rate):

    if rate is None:
        return 0


    text = str(rate)


    numbers = re.findall(
        r"\d+(?:\.\d+)?",
        text
    )


    if not numbers:
        return 0


    return max(
        float(number)
        for number in numbers
    )


# =========================================================
# MATCH CREW
# =========================================================

@app.post("/api/match-crew")
def match_crew(request: dict):

    if not supabase:

        return {

            "success": False,

            "message": "Supabase is not connected",

            "crew": [],

            "count": 0

        }


    try:

        result = (
            supabase
            .table("crew")
            .select("*")
            .execute()
        )

        all_crew = result.data or []


    except Exception as e:

        return {

            "success": False,

            "message": str(e),

            "crew": [],

            "count": 0

        }


    # -----------------------------------------------------
    # BUDGET
    # -----------------------------------------------------

    try:

        budget = float(
            request.get(
                "budget",
                0
            )
        )

    except:

        budget = 0


    # -----------------------------------------------------
    # REQUESTED ROLES
    # -----------------------------------------------------

    requested_roles = request.get(
        "roles",
        []
    )


    required_roles = []


    for item in requested_roles:

        role = normalize_role(
            item.get(
                "role",
                ""
            )
        )


        try:

            quantity = int(
                item.get(
                    "quantity",
                    1
                )
            )

        except:

            quantity = 1


        for _ in range(
            max(quantity, 1)
        ):

            required_roles.append(
                role
            )


    # -----------------------------------------------------
    # MATCH CREW
    # -----------------------------------------------------

    matched = []

    used_ids = set()


    for required_role in required_roles:

        candidates = []


        for worker in all_crew:

            worker_id = worker.get(
                "id"
            )


            if worker_id in used_ids:
                continue


            # Availability

            available = worker.get(
                "available",
                True
            )


            if available is False:
                continue


            # Role

            worker_role = normalize_role(
                worker.get(
                    "role",
                    ""
                )
            )


            if required_role:

                if required_role not in worker_role:

                    continue


            # Rate

            worker_rate = get_max_rate(
                worker.get(
                    "rate",
                    0
                )
            )


            if worker_rate <= 0:
                continue


            # Budget

            if budget > 0:

                if worker_rate > budget:

                    continue


            candidates.append(
                worker
            )


        # -------------------------------------------------
        # SORT BY RELIABILITY + RATING
        # -------------------------------------------------

        candidates.sort(

            key=lambda worker: (

                -float(
                    worker.get(
                        "reliability",
                        0
                    ) or 0
                ),

                -float(
                    worker.get(
                        "rating",
                        0
                    ) or 0
                ),

                get_max_rate(
                    worker.get(
                        "rate",
                        0
                    )
                )

            )

        )


        # -------------------------------------------------
        # SELECT BEST WORKER
        # -------------------------------------------------

        if candidates:

            selected = candidates[0]

            selected_id = selected.get(
                "id"
            )


            matched.append(
                selected
            )


            if selected_id:

                used_ids.add(
                    selected_id
                )


    # =====================================================
    # RETURN MATCHED CREW
    # =====================================================

    return {

        "success": True,

        "message": (
            "Crew matched successfully"
        ),

        "budget": budget,

        "requested_roles": requested_roles,

        "crew": matched,

        "count": len(matched)

    }


# =========================================================
# CREATE EVENT
# =========================================================

@app.post("/api/events")
def create_event(event: dict):

    # The matching system can work even if
    # you haven't created an events table yet.

    if not supabase:

        return {

            "success": False,

            "message": "Supabase is not connected",

            "event": event

        }


    try:

        result = (
            supabase
            .table("events")
            .insert(event)
            .execute()
        )


        return {

            "success": True,

            "message": "Event created successfully",

            "event": result.data

        }


    except Exception as e:

        print(
            "Event insert error:",
            e
        )


        # We don't stop the application if
        # the events table doesn't exist.

        return {

            "success": True,

            "message": (
                "Event received. "
                "Crew matching can continue."
            ),

            "event": event

        }


# =========================================================
# SERVE FRONTEND
# =========================================================
#
# IMPORTANT:
# This MUST be after the API routes above.
#
# It makes FastAPI serve:
#
# /              -> frontend/index.html
# /style.css     -> frontend/style.css
# /app.js        -> frontend/app.js
#
# =========================================================

app.mount(
    "/",
    StaticFiles(
        directory=str(
            FRONTEND_DIR
        ),
        html=True
    ),
    name="frontend"
)