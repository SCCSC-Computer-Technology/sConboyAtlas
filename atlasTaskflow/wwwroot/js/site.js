// Please see documentation at https://learn.microsoft.com/aspnet/core/client-side/bundling-and-minification
// for details on configuring this project to bundle and minify static web assets.

// Write your JavaScript code.

document.addEventListener("click", function (event) {
    // show or hide a password from the login and register forms
    const button = event.target.closest("[data-password-toggle]");

    if (!button) {
        return;
    }

    const input = document.getElementById(button.dataset.passwordToggle);

    if (!input) {
        return;
    }

    const isPassword = input.type === "password";
    input.type = isPassword ? "text" : "password";
    button.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
});

document.querySelectorAll("[data-sortable-table]").forEach(function (table) {
    // add sorting and calendar hover behavior to task tables
    const buttons = table.querySelectorAll("[data-sort]");
    const rows = table.querySelectorAll("tbody tr[data-date]");

    rows.forEach(function (row) {
        row.addEventListener("mouseenter", function () {
            const calendarDay = document.querySelector(`[data-calendar-date="${row.dataset.date}"]`);
            if (calendarDay) {
                calendarDay.classList.add("calendar-hover");
            }
        });

        row.addEventListener("mouseleave", function () {
            const calendarDay = document.querySelector(`[data-calendar-date="${row.dataset.date}"]`);
            if (calendarDay) {
                calendarDay.classList.remove("calendar-hover");
            }
        });
    });

    buttons.forEach(function (button) {
        button.addEventListener("click", function () {
            // sort the table rows using the selected data attribute
            const key = button.dataset.sort;
            const currentDirection = button.dataset.direction === "asc" ? "desc" : "asc";
            buttons.forEach(function (otherButton) {
                otherButton.removeAttribute("data-direction");
            });
            button.dataset.direction = currentDirection;

            const body = table.querySelector("tbody");
            const rows = Array.from(body.querySelectorAll("tr"));
            rows.sort(function (first, second) {
                const firstValue = first.dataset[key] || "";
                const secondValue = second.dataset[key] || "";
                return firstValue.localeCompare(secondValue, undefined, { numeric: true }) * (currentDirection === "asc" ? 1 : -1);
            });
            rows.forEach(function (row) {
                body.appendChild(row);
            });
        });
    });
});

// Keep the reverse hover behavior working for calendar days that are redrawn
// when the user changes month without reloading the page.
document.addEventListener("mouseover", function (event) {
    const calendarDay = event.target.closest("[data-calendar-date]");
    if (!calendarDay || calendarDay.contains(event.relatedTarget)) return;

    calendarDay.classList.add("calendar-hover");
    document.querySelectorAll(`[data-sortable-table] tbody tr[data-date="${calendarDay.dataset.calendarDate}"]`)
        .forEach(row => row.classList.add("task-hover"));
});

document.addEventListener("mouseout", function (event) {
    const calendarDay = event.target.closest("[data-calendar-date]");
    if (!calendarDay || calendarDay.contains(event.relatedTarget)) return;

    calendarDay.classList.remove("calendar-hover");
    document.querySelectorAll(`[data-sortable-table] tbody tr[data-date="${calendarDay.dataset.calendarDate}"]`)
        .forEach(row => row.classList.remove("task-hover"));
});

document.querySelectorAll("[data-async-completion]").forEach(function (form) {
    const checkbox = form.querySelector("[data-completion-toggle]");
    if (checkbox) {
        checkbox.addEventListener("change", function () {
            form.requestSubmit();
        });
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        const checkbox = form.querySelector("[data-completion-toggle]");
        const button = form.querySelector("button[type=submit]");
        const rowOrCard = form.closest("tr, .card");
        const wasComplete = checkbox ? !checkbox.checked : rowOrCard?.classList.contains("border-success");
        const nowComplete = !wasComplete;

        if (checkbox) {
            checkbox.checked = nowComplete;
            checkbox.disabled = true;
        }
        if (button) {
            button.disabled = true;
            button.textContent = nowComplete ? "Mark Incomplete" : "Mark Complete";
        }
        if (rowOrCard) {
            rowOrCard.classList.toggle("focus-row-complete", nowComplete);
            rowOrCard.classList.toggle("border-success", nowComplete);
            const name = rowOrCard.querySelector(".focus-task-name, h4");
            const status = rowOrCard.querySelector("[data-task-status]");
            if (name) name.classList.toggle("text-decoration-line-through", nowComplete);
            if (name) name.classList.toggle("text-muted", nowComplete);
            if (status) status.textContent = nowComplete ? "Complete" : "Open";
        }

        try {
            const response = await fetch(form.action, {
                method: "POST",
                body: new FormData(form),
                credentials: "same-origin",
                headers: { "X-Requested-With": "XMLHttpRequest" }
            });
            if (!response.ok) throw new Error("The completion update failed.");
        } catch (error) {
            if (checkbox) checkbox.checked = wasComplete;
            if (button) button.textContent = wasComplete ? "Mark Incomplete" : "Mark Complete";
            if (rowOrCard) {
                rowOrCard.classList.toggle("focus-row-complete", wasComplete);
                rowOrCard.classList.toggle("border-success", wasComplete);
                const name = rowOrCard.querySelector(".focus-task-name, h4");
                if (name) name.classList.toggle("text-decoration-line-through", wasComplete);
                if (name) name.classList.toggle("text-muted", wasComplete);
                const status = rowOrCard.querySelector("[data-task-status]");
                if (status) status.textContent = wasComplete ? "Complete" : "Open";
            }
            window.alert("The completion could not be saved. Please try again.");
        } finally {
            if (checkbox) checkbox.disabled = false;
            if (button) button.disabled = false;
        }
    });
});

document.querySelectorAll("[data-calendar]").forEach(function (calendar) {
    const title = calendar.querySelector("[data-calendar-title]");
    const grid = calendar.parentElement.querySelector("[data-calendar-grid]");
    const dueDates = new Set(JSON.parse(calendar.dataset.dueDates || "[]"));

    function renderCalendar(monthValue) {
        const [year, month] = monthValue.split("-").map(Number);
        const firstDate = new Date(year, month - 1, 1);
        const daysInMonth = new Date(year, month, 0).getDate();
        const monthName = firstDate.toLocaleDateString(undefined, { month: "long", year: "numeric" });
        const today = new Date().toISOString().slice(0, 10);
        let html = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
            .map(day => `<div class="calendar-heading">${day}</div>`).join("");

        for (let blank = 0; blank < firstDate.getDay(); blank++) {
            html += `<div class="calendar-day calendar-empty"></div>`;
        }
        for (let day = 1; day <= daysInMonth; day++) {
            const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const todayClass = date === today ? " calendar-today" : "";
            const dot = dueDates.has(date) ? "<span class=\"calendar-dot\"></span>" : "";
            html += `<div class="calendar-day${todayClass}" data-calendar-date="${date}"><span>${day}</span>${dot}</div>`;
        }
        calendar.dataset.month = monthValue;
        title.textContent = monthName;
        grid.innerHTML = html;
    }

    calendar.addEventListener("click", function (event) {
        const button = event.target.closest("[data-calendar-nav]");
        if (!button) return;

        const [year, month] = calendar.dataset.month.split("-").map(Number);
        const offset = button.dataset.calendarNav === "next" ? 1 : -1;
        const target = new Date(year, month - 1 + offset, 1);
        renderCalendar(`${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}`);
    });
});
