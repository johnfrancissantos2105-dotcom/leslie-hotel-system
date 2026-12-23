(() => {
    const storagePrefix = "group4Hotel.";
    const storedFields = [
        "guest-name",
        "guest-email",
        "guest-phone",
        "guest-address",
        "guest-count",
        "check-in",
        "check-out",
        "room-choice",
        "payment-method"
    ];
    const rooms = {
        "cozy-single": { name: "Cozy Single Room", price: 120 },
        "ocean-double": { name: "Ocean View Double Room", price: 180 },
        "family-suite": { name: "Family Suite", price: 250 }
    };

    const read = name => sessionStorage.getItem(storagePrefix + name) || "";
    const write = (name, value) => sessionStorage.setItem(storagePrefix + name, value);
    const remove = name => sessionStorage.removeItem(storagePrefix + name);

    function clearReservation() {
        storedFields.forEach(remove);
    }

    function clearLaterSteps(fields) {
        fields.forEach(remove);
    }

    function countNights(checkIn, checkOut) {
        if (!checkIn || !checkOut) {
            return 0;
        }

        const [inYear, inMonth, inDay] = checkIn.split("-").map(Number);
        const [outYear, outMonth, outDay] = checkOut.split("-").map(Number);
        const firstNight = Date.UTC(inYear, inMonth - 1, inDay);
        const lastNight = Date.UTC(outYear, outMonth - 1, outDay);

        return Math.round((lastNight - firstNight) / 86400000);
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

    function getBooking() {
        const room = rooms[read("room-choice")];
        const nights = countNights(read("check-in"), read("check-out"));
        const guestName = read("guest-name");
        const guestEmail = read("guest-email");
        const guestPhone = read("guest-phone");
        const guestAddress = read("guest-address");
        const guestCount = read("guest-count");
        const checkIn = read("check-in");
        const checkOut = read("check-out");

        if (!room || nights < 1 || !guestName || !guestEmail || !guestPhone || !guestAddress || !guestCount) {
            return null;
        }

        return {
            room,
            nights,
            guestName,
            guestEmail,
            guestPhone,
            guestAddress,
            guestCount,
            checkIn,
            checkOut,
            total: room.price * nights
        };
    }

    if (new URLSearchParams(window.location.search).get("new") === "1") {
        clearReservation();
        window.history.replaceState(null, "", window.location.pathname);
    }

    const guestForm = document.querySelector("#guest-info-form");
    if (guestForm) {
        const guestFields = ["guest-name", "guest-email", "guest-phone", "guest-address", "guest-count"];
        const idPhotoField = guestForm.elements.namedItem("guest-id-photo");
        const idPhotoError = document.querySelector("#guest-id-error");
        const idPhotoPreview = document.querySelector("#guest-id-preview");
        const idPhotoPreviewImage = document.querySelector("#guest-id-preview-image");
        const allowedIdTypes = ["image/jpeg", "image/png", "image/webp"];
        let idPhotoPreviewUrl = "";

        guestFields.forEach(name => {
            const field = guestForm.elements.namedItem(name);
            field.value = read(name) || (name === "guest-count" ? "1" : "");
        });

        function validateIdPhoto() {
            const file = idPhotoField.files[0];
            let error = "";

            if (!file) {
                error = "Choose one valid ID image to continue.";
            } else if (!allowedIdTypes.includes(file.type)) {
                error = "Choose a JPG, PNG, or WEBP image.";
            } else if (file.size > 5 * 1024 * 1024) {
                error = "The image must be 5 MB or smaller.";
            }

            idPhotoField.setCustomValidity(error);
            idPhotoError.textContent = error;
            idPhotoError.hidden = !error;

            if (idPhotoPreviewUrl) {
                URL.revokeObjectURL(idPhotoPreviewUrl);
                idPhotoPreviewUrl = "";
            }

            if (!error) {
                idPhotoPreviewUrl = URL.createObjectURL(file);
                idPhotoPreviewImage.src = idPhotoPreviewUrl;
                idPhotoPreview.hidden = false;
            } else {
                idPhotoPreviewImage.removeAttribute("src");
                idPhotoPreview.hidden = true;
            }

            return !error;
        }

        idPhotoField.addEventListener("change", validateIdPhoto);
        window.addEventListener("pagehide", () => {
            if (idPhotoPreviewUrl) {
                URL.revokeObjectURL(idPhotoPreviewUrl);
            }
        });

        guestForm.addEventListener("submit", event => {
            event.preventDefault();
            if (!validateIdPhoto() || !guestForm.reportValidity()) {
                return;
            }

            const formData = new FormData(guestForm);
            guestFields.forEach(name => {
                write(name, String(formData.get(name)));
            });
            clearLaterSteps(["check-in", "check-out", "room-choice", "payment-method"]);
            window.location.assign("dates.html");
        });
    }

    const datesForm = document.querySelector("#stay-dates-form");
    if (datesForm) {
        const checkInField = datesForm.elements.namedItem("check-in");
        const checkOutField = datesForm.elements.namedItem("check-out");
        const dateError = document.querySelector("#stay-dates-error");

        checkInField.value = read("check-in");
        checkOutField.value = read("check-out");

        function validateStayDates() {
            checkOutField.min = checkInField.value;
            const invalidRange = checkInField.value && checkOutField.value && checkOutField.value <= checkInField.value;
            checkOutField.setCustomValidity(invalidRange ? "Check-out must be after check-in." : "");
            dateError.hidden = !invalidRange;
            return !invalidRange;
        }

        checkInField.addEventListener("change", validateStayDates);
        checkOutField.addEventListener("change", validateStayDates);
        validateStayDates();

        datesForm.addEventListener("submit", event => {
            event.preventDefault();
            if (!datesForm.reportValidity() || !validateStayDates()) {
                checkOutField.reportValidity();
                return;
            }

            write("check-in", checkInField.value);
            write("check-out", checkOutField.value);
            clearLaterSteps(["room-choice", "payment-method"]);
            window.location.assign("room-selection.html");
        });
    }

    const roomForm = document.querySelector("#room-selection-form");
    if (roomForm) {
        const roomChoice = roomForm.elements.namedItem("room-choice");
        roomChoice.value = read("room-choice");

        roomForm.addEventListener("submit", event => {
            event.preventDefault();
            if (!roomForm.reportValidity()) {
                return;
            }

            write("room-choice", roomChoice.value);
            clearLaterSteps(["payment-method"]);
            window.location.assign("booking-summary.html");
        });
    }

    const summaryDetails = document.querySelector("#booking-summary-details");
    if (summaryDetails) {
        const booking = getBooking();
        const emptyNotice = document.querySelector("#booking-summary-empty");
        const actions = document.querySelector("#booking-summary-actions");

        if (booking) {
            document.querySelector("#summary-guest-name").textContent = booking.guestName;
            document.querySelector("#summary-guest-email").textContent = booking.guestEmail;
            document.querySelector("#summary-guest-phone").textContent = booking.guestPhone;
            document.querySelector("#summary-guest-address").textContent = booking.guestAddress;
            document.querySelector("#summary-guest-count").textContent = booking.guestCount;
            document.querySelector("#summary-room").textContent = booking.room.name;
            document.querySelector("#summary-check-in").textContent = formatDate(booking.checkIn);
            document.querySelector("#summary-check-out").textContent = formatDate(booking.checkOut);
            document.querySelector("#summary-nights").textContent = String(booking.nights);
            document.querySelector("#summary-nightly-rate").textContent = `${formatPrice(booking.room.price)} per night`;
            document.querySelector("#summary-total").textContent = formatPrice(booking.total);
            summaryDetails.hidden = false;
            actions.hidden = false;
        } else {
            emptyNotice.hidden = false;
        }
    }

    const paymentSummary = document.querySelector("#payment-booking-summary");
    if (paymentSummary) {
        const booking = getBooking();
        const paymentNote = document.querySelector("#payment-booking-note");

        if (booking) {
            paymentSummary.textContent = `${booking.room.name} · ${formatDate(booking.checkIn)} to ${formatDate(booking.checkOut)} · ${booking.nights} night(s) · Estimated total ${formatPrice(booking.total)}`;
            paymentSummary.hidden = false;
        } else {
            paymentNote.textContent = "Complete the guest, dates, room, and summary steps first for a full reservation.";
            paymentNote.hidden = false;
        }
    }

    const paymentForm = document.querySelector("#payment-method-form");
    if (paymentForm) {
        const checkout = document.querySelector("#payment-checkout");
        const checkoutTitle = document.querySelector("#checkout-title");
        const checkoutDescription = document.querySelector("#checkout-description");
        const paymentError = document.querySelector("#payment-error");
        const paymentResult = document.querySelector("#payment-result");
        const paymentMethods = {
            gcash: {
                title: "GCash checkout",
                description: "A live site would continue to GCash's secure checkout. This demo does not ask for your mobile number, MPIN, or OTP.",
                result: "GCash selected. This demo did not process a payment."
            },
            card: {
                title: "Card checkout",
                description: "A live site would open a secure, hosted card checkout. Do not enter card details here; this demo does not collect them.",
                result: "Card payment selected. This demo did not process a payment."
            },
            cash: {
                title: "Pay cash at the hotel",
                description: "No online payment is needed. Pay at the front desk when you arrive.",
                result: "Cash at the hotel selected. This demo did not save a reservation."
            }
        };
        let selectedMethod = read("payment-method");

        if (selectedMethod) {
            const savedChoice = paymentForm.querySelector(`input[value="${selectedMethod}"]`);
            if (savedChoice) {
                savedChoice.checked = true;
            }
        }

        paymentForm.addEventListener("submit", event => {
            event.preventDefault();
            const selection = new FormData(paymentForm).get("payment-method");

            if (typeof selection !== "string" || !Object.prototype.hasOwnProperty.call(paymentMethods, selection)) {
                paymentError.hidden = false;
                return;
            }

            selectedMethod = selection;
            write("payment-method", selectedMethod);
            paymentError.hidden = true;
            paymentResult.hidden = true;
            checkoutTitle.textContent = paymentMethods[selectedMethod].title;
            checkoutDescription.textContent = paymentMethods[selectedMethod].description;
            paymentForm.hidden = true;
            checkout.hidden = false;
            checkoutTitle.focus();
        });

        document.querySelector("#change-payment-method").addEventListener("click", () => {
            checkout.hidden = true;
            paymentForm.hidden = false;
            paymentForm.querySelector("input:checked")?.focus();
        });

        document.querySelector("#confirm-demo-payment").addEventListener("click", () => {
            paymentResult.textContent = paymentMethods[selectedMethod].result;
            paymentResult.hidden = false;
            paymentResult.focus();
        });
    }
})();
