// Mobile Menu Toggle
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('navMenu');

if (hamburger) {
    hamburger.addEventListener('click', function() {
        navMenu.classList.toggle('active');
    });

    // Close menu when a link is clicked
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function() {
            navMenu.classList.remove('active');
        });
    });
}

// Active Navigation Link
function setActiveNav() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-link').forEach(link => {
        const href = link.getAttribute('href');
        if (href === currentPage || (currentPage === '' && href === 'index.html')) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

setActiveNav();

// Back to Top Button
const backToTopBtn = document.getElementById('backToTop');

if (backToTopBtn) {
    window.addEventListener('scroll', function() {
        if (window.pageYOffset > 300) {
            backToTopBtn.classList.add('show');
        } else {
            backToTopBtn.classList.remove('show');
        }
    });

    backToTopBtn.addEventListener('click', function() {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// Counter Animation
function animateCounter() {
    const counters = document.querySelectorAll('.stat-number');
    
    counters.forEach(counter => {
        const target = parseInt(counter.getAttribute('data-target'));
        let count = 0;
        const increment = target / 100;
        
        const updateCount = () => {
            count += increment;
            if (count < target) {
                counter.textContent = Math.ceil(count);
                requestAnimationFrame(updateCount);
            } else {
                counter.textContent = target;
            }
        };
        
        // Check if element is in viewport
        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) {
                updateCount();
                observer.unobserve(counter);
            }
        });
        
        observer.observe(counter);
    });
}

animateCounter();

// Scroll Reveal Animation
function scrollReveal() {
    const reveals = document.querySelectorAll('section, .feature-card, .service-box, .machine-card, .project-card, .testimonial-card');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, { threshold: 0.1 });
    
    reveals.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
}

scrollReveal();

// Form Validation
const contactForm = document.getElementById('contactForm');
const tenderForm = document.getElementById('tenderForm');
const machineryForm = document.getElementById('machineryForm');

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validatePhone(phone) {
    const re = /^[0-9\-\+\s\(\)]{10,}$/;
    return re.test(phone);
}

function handleFormSubmit(form) {
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const formData = new FormData(form);
        const email = formData.get('email');
        const phone = formData.get('phone');
        
        if (!validateEmail(email)) {
            alert('Please enter a valid email address');
            return;
        }
        
        if (!validatePhone(phone)) {
            alert('Please enter a valid phone number');
            return;
        }
        
        // Show success message
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Message Sent Successfully!';
        submitBtn.style.background = '#2ecc71';
        
        // Reset form
        form.reset();
        
        // Restore button
        setTimeout(() => {
            submitBtn.textContent = originalText;
            submitBtn.style.background = '';
        }, 3000);
    });
}

if (contactForm) handleFormSubmit(contactForm);
if (tenderForm) handleFormSubmit(tenderForm);
if (machineryForm) handleFormSubmit(machineryForm);

// Project Filtering
const filterButtons = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');

if (filterButtons.length > 0) {
    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            const filter = this.getAttribute('data-filter');
            
            // Update active button
            filterButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            
            // Filter projects
            projectCards.forEach(card => {
                if (filter === 'all') {
                    card.style.display = 'block';
                    card.style.opacity = '0';
                    card.style.transform = 'scale(0.8)';
                    setTimeout(() => {
                        card.style.opacity = '1';
                        card.style.transform = 'scale(1)';
                        card.style.transition = 'opacity 0.3s, transform 0.3s';
                    }, 10);
                } else if (card.getAttribute('data-category') === filter) {
                    card.style.display = 'block';
                    card.style.opacity = '0';
                    card.style.transform = 'scale(0.8)';
                    setTimeout(() => {
                        card.style.opacity = '1';
                        card.style.transform = 'scale(1)';
                        card.style.transition = 'opacity 0.3s, transform 0.3s';
                    }, 10);
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });
}

// Testimonial Slider
function initTestimonialSlider() {
    const testimonials = document.querySelectorAll('.testimonial-card');
    let currentIndex = 0;
    
    function showTestimonial(index) {
        testimonials.forEach((card, i) => {
            card.style.opacity = i === index ? '1' : '0.5';
            card.style.transform = i === index ? 'scale(1)' : 'scale(0.95)';
        });
    }
    
    // Auto-rotate testimonials every 5 seconds
    setInterval(() => {
        currentIndex = (currentIndex + 1) % testimonials.length;
        showTestimonial(currentIndex);
    }, 5000);
    
    showTestimonial(currentIndex);
}

const testimonialCards = document.querySelectorAll('.testimonial-card');
if (testimonialCards.length > 0) {
    initTestimonialSlider();
}

// Smooth Scroll for Anchor Links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        const href = this.getAttribute('href');
        if (href !== '#') {
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        }
    });
});

// Inquiry Button Functionality
const inquiryButtons = document.querySelectorAll('.inquiry-btn, .service-btn, .rental-btn, .tender-btn');

inquiryButtons.forEach(button => {
    button.addEventListener('click', function(e) {
        e.preventDefault();
        const href = this.getAttribute('href');
        if (href && href.includes('contact')) {
            window.location.href = href;
        }
    });
});

// FAQ Toggle
const faqItems = document.querySelectorAll('.faq-item');

faqItems.forEach(item => {
    const title = item.querySelector('h3');
    if (title) {
        title.style.cursor = 'pointer';
        title.addEventListener('click', function() {
            const content = item.querySelector('p');
            if (content) {
                content.style.maxHeight = content.style.maxHeight === '0px' ? '500px' : '0px';
                content.style.overflow = 'hidden';
                content.style.transition = 'max-height 0.3s ease';
            }
        });
    }
});

// Page Load Animation
window.addEventListener('load', function() {
    document.body.style.opacity = '1';
    document.body.style.transition = 'opacity 0.5s ease';
});

// Utility: Get URL Parameters
function getUrlParam(param) {
    const params = new URLSearchParams(window.location.search);
    return params.get(param);
}

// Set form field values from URL parameters
window.addEventListener('load', function() {
    const queryType = getUrlParam('type');
    const queryInquiry = getUrlParam('inquiry');
    
    if (queryType) {
        const tenderTypeSelect = document.getElementById('tender-type');
        if (tenderTypeSelect && queryType === 'govt-tender') {
            tenderTypeSelect.value = 'government';
        } else if (tenderTypeSelect && queryType === 'pvt-tender') {
            tenderTypeSelect.value = 'private';
        }
    }
    
    if (queryInquiry) {
        const machineTypeSelect = document.getElementById('machine-type');
        if (machineTypeSelect) {
            machineTypeSelect.value = queryInquiry;
        }
    }
});

// Sticky Navigation Background on Scroll
const navbar = document.querySelector('.navbar');
if (navbar) {
    window.addEventListener('scroll', function() {
        if (window.scrollY > 50) {
            navbar.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.2)';
        } else {
            navbar.style.boxShadow = 'var(--box-shadow)';
        }
    });
}

// Hover effect for service cards
const serviceBoxes = document.querySelectorAll('.service-box');
serviceBoxes.forEach(box => {
    box.addEventListener('mouseenter', function() {
        this.style.borderTopColor = 'var(--accent-color)';
    });
    
    box.addEventListener('mouseleave', function() {
        this.style.borderTopColor = 'var(--secondary-color)';
    });
});

// Image Lazy Loading
const images = document.querySelectorAll('img');
if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src || img.src;
                img.classList.remove('lazy');
                imageObserver.unobserve(img);
            }
        });
    });
    
    images.forEach(img => imageObserver.observe(img));
}

// Dynamic Copyright Year
const currentYear = new Date().getFullYear();
const copyrightElements = document.querySelectorAll('.footer-bottom p');
copyrightElements.forEach(el => {
    if (el.textContent.includes('2024')) {
        el.textContent = el.textContent.replace('2024', currentYear);
    }
});

// Add touch events for mobile interactions
document.addEventListener('touchstart', function() {}, true);

// Prevent body scroll when mobile menu is open
if (hamburger && navMenu) {
    hamburger.addEventListener('click', function() {
        if (navMenu.classList.contains('active')) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }
    });
}

// Performance: Optimize animations for reduced motion preference
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.style.scrollBehavior = 'auto';
    const style = document.createElement('style');
    style.textContent = '* { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }';
    document.head.appendChild(style);
}

// Form Input Enhancement
const inputs = document.querySelectorAll('input, textarea, select');
inputs.forEach(input => {
    input.addEventListener('focus', function() {
        this.parentElement.style.transform = 'scale(1.02)';
    });
    
    input.addEventListener('blur', function() {
        this.parentElement.style.transform = 'scale(1)';
    });
});

console.log('Veko Construction Website - All features loaded successfully!');
