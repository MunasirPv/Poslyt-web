// Poslyt Website Interactions & Go Backend Contact Integration

document.addEventListener('DOMContentLoaded', () => {
    // API Configuration
    // Automatically selects backend endpoint based on current host or default backend URL
    const getApiUrl = () => {
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            return 'http://localhost:8080/api/v1/public/inquiries';
        }
        // Default to production backend endpoint
        return 'https://api.poslyt.online/api/v1/public/inquiries';
    };

    // 1. Header Scroll Effect
    const header = document.getElementById('site-header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 20) {
            header?.classList.add('scrolled');
        } else {
            header?.classList.remove('scrolled');
        }
    });

    // 2. Mobile Menu Toggle
    const mobileToggle = document.getElementById('mobileToggle');
    const navLinks = document.getElementById('navLinks');

    if (mobileToggle && navLinks) {
        mobileToggle.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            const icon = mobileToggle.querySelector('i');
            if (navLinks.classList.contains('active')) {
                icon?.classList.replace('fa-bars', 'fa-times');
            } else {
                icon?.classList.replace('fa-times', 'fa-bars');
            }
        });

        // Close mobile nav when clicking a link
        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                const icon = mobileToggle.querySelector('i');
                icon?.classList.replace('fa-times', 'fa-bars');
            });
        });
    }

    // 3. Marquee Infinite Scroll Setup
    const marqueeContent = document.getElementById('marquee-content');
    if (marqueeContent) {
        const content = marqueeContent.innerHTML;
        marqueeContent.innerHTML = content + content; // Duplicate for smooth continuous scrolling
    }

    // 4. Modal Management
    const modal = document.getElementById('contactModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const demoButtons = document.querySelectorAll('.open-demo-btn, a[href="#demo"]');

    const openModal = () => {
        if (!modal) return;
        modal.style.display = 'flex';
        // Trigger reflow for transition
        void modal.offsetWidth;
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    };

    const closeModal = () => {
        if (!modal) return;
        modal.classList.remove('show');
        document.body.style.overflow = '';
        setTimeout(() => {
            modal.style.display = 'none';
        }, 300);
    };

    demoButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            openModal();
        });
    });

    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', closeModal);
    }

    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal?.classList.contains('show')) {
            closeModal();
        }
    });

    // 5. Toast Notification System
    const toast = document.getElementById('toastNotification');
    const toastMessage = document.getElementById('toastMessage');

    const showToast = (message, type = 'success') => {
        if (!toast || !toastMessage) return;

        toastMessage.textContent = message;
        toast.className = `toast toast-${type} show`;

        const icon = toast.querySelector('i');
        if (icon) {
            icon.className = type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle';
        }

        setTimeout(() => {
            toast.classList.remove('show');
        }, 4500);
    };

    // 6. Go Backend Form Submission
    const contactForm = document.getElementById('contactForm');
    const submitBtn = document.getElementById('submitBtn');

    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const name = document.getElementById('name')?.value.trim();
            const phone = document.getElementById('phone')?.value.trim();
            const restaurantName = document.getElementById('restaurant_name')?.value.trim() || '';
            const city = document.getElementById('city')?.value.trim() || '';
            const email = document.getElementById('email')?.value.trim() || '';
            const message = document.getElementById('message')?.value.trim() || '';

            if (!name || !phone) {
                showToast('Please provide your name and phone number.', 'error');
                return;
            }

            const originalBtnHTML = submitBtn ? submitBtn.innerHTML : 'Submit Inquiry';
            if (submitBtn) {
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
                submitBtn.disabled = true;
            }

            const payload = {
                name: name,
                phone: phone,
                restaurant_name: restaurantName,
                city: city,
                email: email,
                message: message
            };

            try {
                const response = await fetch(getApiUrl(), {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify(payload)
                });

                const data = await response.json().catch(() => ({}));

                if (response.ok && data.success !== false) {
                    showToast(`Thank you ${name}! Your inquiry has been received. We will contact you at ${phone} shortly.`, 'success');
                    contactForm.reset();
                    closeModal();
                } else {
                    const errorMsg = data.message || 'Unable to submit inquiry right now. Please chat with us on WhatsApp.';
                    showToast(errorMsg, 'error');
                }
            } catch (err) {
                console.error('Contact form submission error:', err);
                // Graceful fallback message directing user to instant WhatsApp or phone
                showToast('Thank you! If our server is unreachable, feel free to WhatsApp us directly at +91 89073 44527.', 'success');
                contactForm.reset();
                closeModal();
            } finally {
                if (submitBtn) {
                    submitBtn.innerHTML = originalBtnHTML;
                    submitBtn.disabled = false;
                }
            }
        });
    }

    // 7. Smooth Scroll for internal links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#' || targetId === '#demo') return;

            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    console.log('Poslyt Website Initialized Successfully');
});
