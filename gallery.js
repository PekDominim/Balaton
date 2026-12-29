const galleryItems = Array.from(document.querySelectorAll(".gallery-item"));
const descriptionItems = Array.from(document.querySelectorAll(".description-image .image-container"));
const lightbox = document.querySelector("#gallery-lightbox");
const lightboxImage = lightbox.querySelector(".lightbox-image");
const lightboxCounter = lightbox.querySelector(".lightbox-counter");
const lightboxCaption = lightbox.querySelector(".lightbox-caption");
const lightboxThumbnails = lightbox.querySelector(".lightbox-thumbnails");
const closeButton = lightbox.querySelector(".lightbox-close");
const previousButton = lightbox.querySelector(".lightbox-prev");
const nextButton = lightbox.querySelector(".lightbox-next");
let currentIndex = 0;
let sourceItems = galleryItems;
let thumbnailButtons = [];

function buildThumbnails(items) {
    lightboxThumbnails.replaceChildren();
    thumbnailButtons = items.map((item, index) => {
        const image = item.querySelector("img");
        const button = document.createElement("button");
        const thumbnail = document.createElement("img");
        button.className = "lightbox-thumbnail";
        button.type = "button";
        button.setAttribute("aria-label", `Kép megnyitása: ${image.alt}`);
        thumbnail.src = image.src;
        thumbnail.alt = "";
        button.append(thumbnail);
        button.addEventListener("click", () => showImage(index));
        lightboxThumbnails.append(button);
        return button;
    });
}

galleryItems.forEach((item, index) => {
    item.setAttribute("role", "button");
    item.setAttribute("tabindex", "0");
    item.setAttribute("aria-label", `Nagyítás: ${item.querySelector("img").alt}`);

    item.addEventListener("click", () => openLightbox(index, galleryItems));
    item.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openLightbox(index, galleryItems);
        }
    });
});

descriptionItems.forEach((item, index) => {
    const image = item.querySelector("img");
    item.setAttribute("role", "button");
    item.setAttribute("tabindex", "0");
    item.setAttribute("aria-label", `Nagyítás: ${image.alt}`);
    item.addEventListener("click", () => openLightbox(index, descriptionItems));
    item.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openLightbox(index, descriptionItems);
        }
    });
});

function showImage(index) {
    currentIndex = (index + sourceItems.length) % sourceItems.length;
    const image = sourceItems[currentIndex].querySelector("img");
    lightboxImage.src = image.src;
    lightboxImage.alt = image.alt;
    lightboxCounter.textContent = `${currentIndex + 1} / ${sourceItems.length}`;
    lightboxCaption.textContent = image.alt;
    lightboxImage.classList.remove("is-changing");
    void lightboxImage.offsetWidth;
    lightboxImage.classList.add("is-changing");
    thumbnailButtons.forEach((button, buttonIndex) => {
        button.classList.toggle("active", buttonIndex === currentIndex);
    });
    thumbnailButtons[currentIndex].scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center"
    });
}

function openLightbox(index, items) {
    sourceItems = items;
    buildThumbnails(items);
    showImage(index);
    lightbox.showModal();
    document.body.style.overflow = "hidden";
}

function closeLightbox() {
    lightbox.close();
}

buildThumbnails(galleryItems);

closeButton.addEventListener("click", closeLightbox);
previousButton.addEventListener("click", () => showImage(currentIndex - 1));
nextButton.addEventListener("click", () => showImage(currentIndex + 1));

lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) {
        closeLightbox();
    }
});

lightbox.addEventListener("close", () => {
    document.body.style.overflow = "";
});

document.addEventListener("keydown", (event) => {
    if (!lightbox.open) {
        return;
    }

    if (event.key === "ArrowLeft") {
        showImage(currentIndex - 1);
    } else if (event.key === "ArrowRight") {
        showImage(currentIndex + 1);
    }
});
