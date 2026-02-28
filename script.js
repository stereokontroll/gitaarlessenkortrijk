document.addEventListener("DOMContentLoaded", () => {
    const menuToggle = document.querySelector(".menu-toggle");
    const navLinks = document.querySelector(".nav-links");
    const navItems = document.querySelectorAll(".nav-links a");

    // Toggle het mobiele menu open en dicht
    menuToggle.addEventListener("click", () => {
        navLinks.classList.toggle("active");
    });

    // Sluit het menu automatisch als er op een link geklikt wordt (op mobiel)
    navItems.forEach(item => {
        item.addEventListener("click", () => {
            if (navLinks.classList.contains("active")) {
                navLinks.classList.remove("active");
            }
        });
    });
});