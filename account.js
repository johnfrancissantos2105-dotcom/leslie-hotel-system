(() => {
    const storagePrefix = "group4Hotel.";
    const read = name => sessionStorage.getItem(storagePrefix + name) || "";
    const write = (name, value) => sessionStorage.setItem(storagePrefix + name, value);

    const loginForm = document.querySelector("#demo-login-form");
    if (loginForm) {
        loginForm.addEventListener("submit", event => {
            event.preventDefault();
            if (!loginForm.reportValidity()) {
                return;
            }

            const email = loginForm.querySelector("#login-email").value.trim();
            write("demo-account-email", email);
            window.location.assign("dashboard.html");
        });
    }

    const facebookLogin = document.querySelector("#facebook-login");
    if (facebookLogin) {
        facebookLogin.addEventListener("click", () => {
            document.querySelector("#facebook-login-notice").hidden = false;
        });
    }

    const googleLogin = document.querySelector("#google-login");
    if (googleLogin) {
        googleLogin.addEventListener("click", () => {
            document.querySelector("#google-login-notice").hidden = false;
        });
    }

    const createAccountForm = document.querySelector("#demo-create-account-form");
    if (createAccountForm) {
        const password = createAccountForm.querySelector("#create-password");
        const confirmation = createAccountForm.querySelector("#confirm-password");
        const passwordError = document.querySelector("#create-account-error");

        [password, confirmation].forEach(field => {
            field.addEventListener("input", () => {
                passwordError.hidden = true;
            });
        });

        createAccountForm.addEventListener("submit", event => {
            event.preventDefault();
            if (!createAccountForm.reportValidity()) {
                return;
            }

            if (password.value !== confirmation.value) {
                passwordError.hidden = false;
                confirmation.focus();
                return;
            }

            const formData = new FormData(createAccountForm);
            const name = String(formData.get("create-name")).trim();
            const email = String(formData.get("create-email")).trim();
            write("demo-account-email", email);
            write("account-profile-name", name);
            write("account-profile-email", email);
            write("account-profile-phone", "");
            write("account-profile-address", "");
            window.location.assign("dashboard.html");
        });
    }

    const dashboard = document.querySelector("#customer-dashboard");
    if (!dashboard) {
        return;
    }

    const loginRequired = document.querySelector("#dashboard-login-required");
    const accountEmail = read("demo-account-email");
    if (!accountEmail) {
        loginRequired.hidden = false;
        return;
    }

    dashboard.hidden = false;
    const welcome = document.querySelector("#dashboard-welcome");
    const savedProfileName = read("account-profile-name");
    welcome.textContent = `Welcome, ${savedProfileName || accountEmail}.`;

    const rooms = {
        "cozy-single": { name: "Cozy Single Room", price: 120 },
        "ocean-double": { name: "Ocean View Double Room", price: 180 },
        "family-suite": { name: "Family Suite", price: 250 }
    };

    function countNights(checkIn, checkOut) {
        if (!checkIn || !checkOut) {
            return 0;
        }

        const [inYear, inMonth, inDay] = checkIn.split("-").map(Number);
        const [outYear, outMonth, outDay] = checkOut.split("-").map(Number);
        const firstNight = Date.UTC(inYear, inMonth - 1, inDay);
        const lastNight = Date.UTC(outYear, outMonth - 1, outDay);
        const nights = Math.round((lastNight - firstNight) / 86400000);

        return Number.isFinite(nights) ? nights : 0;
    }

    function formatDate(value) {
        const [year, month, day] = value.split("-").map(Number);
        return new Intl.DateTimeFormat("en-PH", {
            year: "numeric",
            month: "long",
            day: "numeric"
        }).format(new Date(year, month - 1, day));
    }

    function formatPrice(value) {
        return `₱${value.toLocaleString("en-PH")}`;
    }

    function getBookingDraft() {
        const room = rooms[read("room-choice")];
        const checkIn = read("check-in");
        const checkOut = read("check-out");
        const nights = countNights(checkIn, checkOut);
        const guestName = read("guest-name");
        const guestEmail = read("guest-email");
        const guestPhone = read("guest-phone");
        const guestAddress = read("guest-address");
        const guestCount = read("guest-count");

        if (!room || nights < 1 || !guestName || !guestEmail || !guestPhone || !guestAddress || !guestCount) {
            return null;
        }

        return {
            room,
            checkIn,
            checkOut,
            nights,
            guestCount,
            total: room.price * nights
        };
    }

    const booking = getBookingDraft();
    const nextStay = document.querySelector("#dashboard-next-stay");
    const reservationStatus = document.querySelector("#dashboard-reservation-status");
    const stayDates = document.querySelector("#dashboard-stay-dates");
    const roomName = document.querySelector("#dashboard-room");
    const amountDue = document.querySelector("#dashboard-amount-due");
    const bookingStatus = document.querySelector("#dashboard-booking-status");
    const reservationCard = document.querySelector("#dashboard-reservation-card");

    if (booking) {
        const dateLabel = `${formatDate(booking.checkIn)} – ${formatDate(booking.checkOut)}`;
        const estimate = formatPrice(booking.total);

        nextStay.textContent = formatDate(booking.checkIn);
        reservationStatus.textContent = "Demo draft";
        stayDates.textContent = dateLabel;
        roomName.textContent = booking.room.name;
        amountDue.textContent = estimate;
        bookingStatus.textContent = "Booking draft only — not confirmed or saved as a real reservation.";
        document.querySelector("#dashboard-booking-room").textContent = booking.room.name;
        document.querySelector("#dashboard-booking-dates").textContent = dateLabel;
        document.querySelector("#dashboard-booking-guests").textContent = booking.guestCount;
        document.querySelector("#dashboard-booking-total").textContent = estimate;
        reservationCard.hidden = false;
    }

    const paymentMethods = {
        gcash: "GCash selected (not paid)",
        card: "Card selected (not paid)",
        cash: "Cash at hotel selected (not paid)"
    };
    document.querySelector("#dashboard-payment-method").textContent =
        paymentMethods[read("payment-method")] || "None selected";

    const profileForm = document.querySelector("#account-profile-form");
    const profileFields = {
        name: {
            id: "profile-name",
            fallback: read("guest-name")
        },
        email: {
            id: "profile-email",
            fallback: read("guest-email") || accountEmail
        },
        phone: {
            id: "profile-phone",
            fallback: read("guest-phone")
        },
        address: {
            id: "profile-address",
            fallback: read("guest-address")
        }
    };

    Object.entries(profileFields).forEach(([key, field]) => {
        const savedValue = sessionStorage.getItem(storagePrefix + `account-profile-${key}`);
        document.querySelector(`#${field.id}`).value = savedValue === null ? field.fallback : savedValue;
    });

    profileForm.addEventListener("submit", event => {
        event.preventDefault();
        if (!profileForm.reportValidity()) {
            return;
        }

        const formData = new FormData(profileForm);
        Object.keys(profileFields).forEach(key => {
            write(`account-profile-${key}`, String(formData.get(`profile-${key}`)).trim());
        });

        const updatedEmail = String(formData.get("profile-email")).trim();
        write("demo-account-email", updatedEmail);
        welcome.textContent = `Welcome, ${String(formData.get("profile-name")).trim()}.`;
        document.querySelector("#profile-save-status").hidden = false;
    });

    document.querySelector("#demo-cancel-request").addEventListener("click", () => {
        document.querySelector("#demo-cancel-message").hidden = false;
    });

    document.querySelector("#demo-sign-out").addEventListener("click", () => {
        Object.keys(sessionStorage)
            .filter(key => key.startsWith(storagePrefix))
            .forEach(key => sessionStorage.removeItem(key));
        window.location.replace("login.html");
    });
})();
