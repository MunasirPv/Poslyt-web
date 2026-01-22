// Basic interactions for Poslyt Website

document.addEventListener('DOMContentLoaded', () => {
    // 1. Mobile Menu Toggle (if we add a hamburger menu later, avoiding for now to keep it simple as per design)
    // For now, smooth scrolling is handled by CSS html { scroll-behavior: smooth; } but we can enforce it here if needed for older browsers.

    // 2. Marquee Infinite Scroll Setup
    const marqueeContent = document.getElementById('marquee-content');
    if (marqueeContent) {
        // Clone the content to ensure seamless scrolling
        const content = marqueeContent.innerHTML;
        marqueeContent.innerHTML = content + content; // Duplicate once
    }

    // 3. Smooth Scroll for Anchor Links (polishing)
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;

            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                targetElement.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });

    // 4. Contact Modal Logic
    const modal = document.getElementById("contactModal");
    const closeBtn = document.querySelector(".close-btn");
    const contactForm = document.getElementById("contactForm");

    // Open modal on "Buy Now" click
    // Note: We are attaching this to all links with href="#pricing" or explicit buy buttons if we had a specific class
    // Let's target the specific "Buy Now" buttons.
    // In index.html we have: reference to #pricing. Let's hijack those clicks if they are "Buy Now" 
    // Or better, let's change the "Buy Now" buttons in HTML to have a specific class or ID, 
    // BUT since I can't easily change HTML again without another tool call, 
    // I will select them by their text content or context.
    // Actually, looking at index.html, the hero button says "Buy Now - ₹5000" and the pricing button says "Buy Now".

    document.querySelectorAll('a[href="#pricing"], .btn').forEach(btn => {
        if (btn.textContent.includes('Buy Now') || btn.textContent.includes('Get Started')) {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                modal.classList.add('show');
                modal.style.display = "block"; // Fallback/Basic
            });
        }
    });

    // Close Modal
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.classList.remove('show');
            setTimeout(() => { modal.style.display = "none"; }, 300);
        });
    }

    window.addEventListener('click', (e) => {
        if (e.target == modal) {
            modal.classList.remove('show');
            setTimeout(() => { modal.style.display = "none"; }, 300);
        }
    });

    // Form Submission (Google Sheets Integration)
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn.textContent;
            submitBtn.textContent = 'Submitting...';
            submitBtn.disabled = true;

            const name = document.getElementById('name').value;
            const phone = document.getElementById('phone').value;
            const message = document.getElementById('message').value;

            // Google Form IDs
            const GOOGLE_FORM_URL = 'https://docs.google.com/forms/u/0/d/e/1FAIpQLSdimjBQ1RXfro2iVK6wrs3J6qM4uUtrOjvcju555Fxps-gE2Q/formResponse';
            const ENTRY_ID_NAME = 'entry.367570410';
            const ENTRY_ID_PHONE = 'entry.584123093';
            const ENTRY_ID_MESSAGE = 'entry.710744661';

            const formData = new FormData();
            formData.append(ENTRY_ID_NAME, name);
            formData.append(ENTRY_ID_PHONE, phone);
            formData.append(ENTRY_ID_MESSAGE, message);

            fetch(GOOGLE_FORM_URL, {
                method: 'POST',
                mode: 'no-cors', // Important to avoid CORS errors
                body: formData
            })
                .then(() => {
                    alert(`Thanks ${name}! We have received your inquiry. We will contact you at ${phone} shortly.`);
                    modal.classList.remove('show');
                    setTimeout(() => { modal.style.display = "none"; }, 300);
                    contactForm.reset();
                })
                .catch((error) => {
                    console.error('Error!', error.message);
                    alert('Something went wrong. Please try again later.');
                })
                .finally(() => {
                    submitBtn.textContent = originalBtnText;
                    submitBtn.disabled = false;
                });
        });
    }

    console.log('Poslyt Website Loaded Successfully');
});
