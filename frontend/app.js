// =========================================================
// API
// =========================================================

const API = "";



// =========================================================
// SHOW APP
// =========================================================



function login() {
    showApp();
}


function showApp() {
    const landing = document.getElementById("landing");
    const app = document.getElementById("app");

    if (landing) {
        landing.classList.add("hidden");
    }

    if (app) {
        app.classList.remove("hidden");
    }

    showPage("dashboard");
}


// =========================================================
// SHOW PAGE
// =========================================================

function showPage(page) {

    document
        .querySelectorAll(".content")
        .forEach(section => {

            section.classList.add(
                "hidden"
            );

        });


    const target =
        document.getElementById(page);


    if (target) {

        target.classList.remove(
            "hidden"
        );

    }


    const titles = {

        dashboard: "Dashboard",

        create: "Create Event",

        preferences: "Create Event",

        crew: "Crew"

    };


    const pageTitle =
        document.getElementById(
            "page-title"
        );


    if (pageTitle) {

        pageTitle.innerText =
            titles[page] || "CrewConnect";

    }


    if (page === "crew") {

        loadCrew();

    }

}


// =========================================================
// PREFERENCES
// =========================================================

function showPreferences() {

    document
        .getElementById("create")
        .classList
        .add("hidden");


    document
        .getElementById("preferences")
        .classList
        .remove("hidden");


    document
        .getElementById("page-title")
        .innerText = "Create Event";

}


// =========================================================
// QUANTITY
// =========================================================

function changeQty(
    button,
    change
) {

    const quantity =
        button
            .parentElement
            .querySelector("b");


    let value =
        parseInt(
            quantity.innerText
        );


    value += change;


    if (value < 1) {

        value = 1;

    }


    quantity.innerText =
        value;


    updateWorkerCount();
}


// =========================================================
// REMOVE ROLE
// =========================================================

function removeRole(button) {

    button
        .parentElement
        .remove();


    updateWorkerCount();
}


// =========================================================
// ADD ROLE
// =========================================================

function addRole() {

    const roles =
        document.getElementById(
            "roles"
        );


    const div =
        document.createElement(
            "div"
        );


    div.className = "role";


    div.innerHTML = `

        <select>

            <option>Photographer</option>

            <option>Videographer</option>

            <option>Sound Engineer</option>

            <option>Security</option>

            <option>Decorator</option>

            <option>Emcee / Anchor</option>

            <option>Catering</option>

            <option>Electrician</option>

            <option>Cleaning Crew</option>

            <option>Usher</option>

        </select>


        <span>QUANTITY</span>


        <div class="quantity">

            <button
                onclick="changeQty(this,-1)"
            >
                −
            </button>

            <b>1</b>

            <button
                onclick="changeQty(this,1)"
            >
                +
            </button>

        </div>


        <button
            class="delete"
            onclick="removeRole(this)"
        >
            🗑
        </button>

    `;


    roles.appendChild(
        div
    );


    updateWorkerCount();
}


// =========================================================
// UPDATE WORKER COUNT
// =========================================================

function updateWorkerCount() {

    let total = 0;


    document
        .querySelectorAll(
            ".quantity b"
        )
        .forEach(item => {

            total += parseInt(
                item.innerText
            );

        });


    const count =
        document.getElementById(
            "workerCount"
        );


    if (count) {

        count.innerText =
            total;

    }
}


// =========================================================
// CREATE EVENT + FIND CREW
// =========================================================

async function createEvent() {

    const budgetElement =
        document.getElementById(
            "budget"
        );


    const budget =
        Number(
            budgetElement.value
        );


    if (!budget || budget <= 0) {

        alert(
            "Please enter a valid budget."
        );

        return;

    }


    const roles = [];


    document
        .querySelectorAll(
            ".role"
        )
        .forEach(role => {

            const select =
                role.querySelector(
                    "select"
                );


            const quantity =
                role.querySelector(
                    ".quantity b"
                );


            if (!select || !quantity) {
                return;
            }


            roles.push({

                role:
                    select.value,

                quantity:
                    Number(
                        quantity.innerText
                    )

            });

        });


    if (roles.length === 0) {

        alert(
            "Please add at least one crew requirement."
        );

        return;

    }


    const event = {

        budget: budget,

        roles: roles

    };


    console.log(
        "Sending event:",
        event
    );


    try {

        // ---------------------------------------------
        // CREATE EVENT
        // ---------------------------------------------

        const eventResponse =
            await fetch(
                `${API}/api/events`,
                {

                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify(
                            event
                        )

                }
            );


        const eventData =
            await eventResponse.json();


        console.log(
            "Event response:",
            eventData
        );


        // ---------------------------------------------
        // FIND CREW
        // ---------------------------------------------

        const crewResponse =
            await fetch(
                `${API}/api/match-crew`,
                {

                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify(
                            event
                        )

                }
            );


        const crewData =
            await crewResponse.json();


        console.log(
            "Matched crew:",
            crewData
        );


        if (!crewData.success) {

            alert(
                crewData.message ||
                "Could not find matching crew."
            );

            return;

        }


        window.matchedCrew =
            crewData.crew || [];


        alert(
            crewData.count +
            " crew member(s) found!"
        );


        showPage("crew");


        displayMatchedCrew(
            window.matchedCrew
        );


    }

    catch (error) {

        console.error(
            "Error:",
            error
        );


        alert(
            "Could not connect to backend."
        );

    }

}


// =========================================================
// LOAD ALL CREW
// =========================================================

async function loadCrew() {

    const grid =
        document.getElementById(
            "crewGrid"
        );


    if (!grid) {
        return;
    }


    grid.innerHTML = `
        <p>Loading crew from database...</p>
    `;


    try {

        const response =
            await fetch(
                `${API}/api/crew`
            );


        if (!response.ok) {

            throw new Error(
                "Crew API failed"
            );

        }


        const workers =
            await response.json();


        console.log(
            "Crew from Supabase:",
            workers
        );


        displayMatchedCrew(
            workers
        );


    }

    catch (error) {

        console.error(
            error
        );


        grid.innerHTML = `
            <div>
                <h3>
                    Could not load crew
                </h3>

                <p>
                    Check that FastAPI
                    and Supabase are running.
                </p>
            </div>
        `;

    }

}


// =========================================================
// DISPLAY CREW CARDS
// =========================================================

function displayMatchedCrew(
    workers
) {

    const grid =
        document.getElementById(
            "crewGrid"
        );


    if (!grid) {
        return;
    }


    grid.innerHTML = "";


    if (
        !workers ||
        workers.length === 0
    ) {

        grid.innerHTML = `

            <div>

                <h3>
                    No matching crew found
                </h3>

                <p>
                    Try increasing the
                    budget or changing
                    the requirements.
                </p>

            </div>

        `;

        return;

    }


    workers.forEach(worker => {

        const card =
            document.createElement(
                "div"
            );


        card.className =
            "crew-card";


        const name =
            worker.name ||
            "Unknown";


        const initial =
            name
                .charAt(0)
                .toUpperCase();


        card.innerHTML = `

            <div class="crew-top">

                <div class="avatar">

                    ${initial}

                </div>


                <div>

                    <h3>
                        ${name}
                    </h3>


                    <span class="role-tag">

                        ${worker.role || "Crew"}

                    </span>

                </div>

            </div>


            <div class="crew-info">

                <div>

                    ◉
                    ${worker.location || "Unknown"}

                </div>


                <div>

                    ★

                    <strong>
                        ${worker.rating ?? 0}
                    </strong>

                    / 5.0 Rating

                </div>


                <div>

                    ♢

                    <strong>
                        ${worker.reliability ?? 0}%
                    </strong>

                    Reliability

                </div>


                <div>

                    ${
                        worker.available
                            ? "🟢 Available"
                            : "🔴 Unavailable"
                    }

                </div>

            </div>


            <div class="crew-bottom">

                <div>

                    <small>
                        RATE
                    </small>

                    <br>

                    <strong>
                        ${worker.rate || "N/A"}
                    </strong>

                </div>


                <button
                    class="contact"
                    onclick="contactCrew('${worker.id || ""}')"
                >

                    ✉ Contact

                </button>

            </div>

        `;


        grid.appendChild(
            card
        );

    });

}


// =========================================================
// CONTACT
// =========================================================

function contactCrew(id) {

    if (!id) {

        alert(
            "Crew member ID not available."
        );

        return;

    }


    alert(
        "Crew member selected: " +
        id
    );

}