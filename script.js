/**
 * OWAIS KHAN - SOFTWARE ENGINEER PORTFOLIO
 * Vanilla JavaScript Implementation
 * Features: Typewriter, ScrollSpy, Mobile Drawer, Project Filters,
 * Modal Details, 1-Click Clipboard, Form Validation, Scroll Reveal
 */

document.addEventListener('DOMContentLoaded', () => {
  // =========================================================================
  // 1. Dynamic Typewriter Effect
  // =========================================================================
  const typewriterElement = document.getElementById('typewriter');
  const roles = [
    'Software Engineer',
    'Flutter Developer',
    'Full Stack Developer',
    'Mobile App Specialist',
    'Backend & API Engineer'
  ];

  let currentRoleIndex = 0;
  let currentCharIndex = 0;
  let isDeleting = false;
  let typingSpeed = 100;

  function typeRole() {
    const fullText = roles[currentRoleIndex];

    if (isDeleting) {
      typewriterElement.textContent = fullText.substring(0, currentCharIndex - 1);
      currentCharIndex--;
      typingSpeed = 50;
    } else {
      typewriterElement.textContent = fullText.substring(0, currentCharIndex + 1);
      currentCharIndex++;
      typingSpeed = 110;
    }

    if (!isDeleting && currentCharIndex === fullText.length) {
      typingSpeed = 2200; // Pause at full word
      isDeleting = true;
    } else if (isDeleting && currentCharIndex === 0) {
      isDeleting = false;
      currentRoleIndex = (currentRoleIndex + 1) % roles.length;
      typingSpeed = 400; // Pause before typing new word
    }

    setTimeout(typeRole, typingSpeed);
  }

  if (typewriterElement) {
    typeRole();
  }

  // =========================================================================
  // 2. Sticky Navbar & Active ScrollSpy
  // =========================================================================
  const navbar = document.getElementById('navbar');
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link, .mobile-nav-link');

  function handleNavbarScroll() {
    if (window.scrollY > 40) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }

    // ScrollSpy
    const scrollPosition = window.scrollY + 120;

    sections.forEach(section => {
      const sectionTop = section.offsetTop;
      const sectionHeight = section.offsetHeight;
      const sectionId = section.getAttribute('id');

      if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
        navLinks.forEach(link => {
          if (link.getAttribute('href') === `#${sectionId}`) {
            link.classList.add('active');
          } else {
            link.classList.remove('active');
          }
        });
      }
    });

    // Back to top button visibility
    const backToTopBtn = document.getElementById('backToTopBtn');
    if (backToTopBtn) {
      if (window.scrollY > 400) {
        backToTopBtn.classList.add('visible');
      } else {
        backToTopBtn.classList.remove('visible');
      }
    }
  }

  window.addEventListener('scroll', handleNavbarScroll, { passive: true });

  // =========================================================================
  // 3. Mobile Hamburger Navigation Drawer
  // =========================================================================
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const mobileNav = document.getElementById('mobileNav');
  const mobileOverlay = document.getElementById('mobileOverlay');
  const mobileLinks = document.querySelectorAll('.mobile-nav-link');

  function openMobileMenu() {
    hamburgerBtn.classList.add('active');
    hamburgerBtn.setAttribute('aria-expanded', 'true');
    mobileNav.classList.add('open');
    mobileOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileMenu() {
    hamburgerBtn.classList.remove('active');
    hamburgerBtn.setAttribute('aria-expanded', 'false');
    mobileNav.classList.remove('open');
    mobileOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  if (hamburgerBtn) {
    hamburgerBtn.addEventListener('click', () => {
      if (mobileNav.classList.contains('open')) {
        closeMobileMenu();
      } else {
        openMobileMenu();
      }
    });
  }

  if (mobileOverlay) {
    mobileOverlay.addEventListener('click', closeMobileMenu);
  }

  mobileLinks.forEach(link => {
    link.addEventListener('click', closeMobileMenu);
  });

  // =========================================================================
  // 4. Toast Notification Manager
  // =========================================================================
  const toastContainer = document.getElementById('toastContainer');

  function showToast(message, type = 'success') {
    if (!toastContainer) return;

    const toast = document.createElement('div');
    toast.className = 'toast';

    const iconSvg = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
        <polyline points="22 4 12 14.01 9 11.01"></polyline>
      </svg>
    `;

    toast.innerHTML = `${iconSvg}<span>${message}</span>`;
    toastContainer.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => {
        if (toast.parentElement) {
          toast.remove();
        }
      }, 300);
    }, 3200);
  }

  // =========================================================================
  // 5. One-Click Copy to Clipboard
  // =========================================================================
  const copyButtons = document.querySelectorAll('.copy-action-btn');

  copyButtons.forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const textToCopy = btn.getAttribute('data-copy');

      if (!textToCopy) return;

      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(textToCopy);
        } else {
          // Fallback
          const textArea = document.createElement('textarea');
          textArea.value = textToCopy;
          textArea.style.position = 'fixed';
          textArea.style.left = '-999999px';
          document.body.appendChild(textArea);
          textArea.focus();
          textArea.select();
          document.execCommand('copy');
          textArea.remove();
        }

        showToast(`Copied "${textToCopy}" to clipboard!`);
      } catch (err) {
        showToast(`Failed to copy: ${textToCopy}`);
      }
    });
  });

  // =========================================================================
  // 6. Project Category Filter
  // =========================================================================
  const filterBtns = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('.project-card');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Update active button
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filterValue = btn.getAttribute('data-filter');

      projectCards.forEach(card => {
        const category = card.getAttribute('data-category');

        if (filterValue === 'all' || category === filterValue) {
          card.style.display = 'flex';
          setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
          }, 50);
        } else {
          card.style.opacity = '0';
          card.style.transform = 'translateY(20px)';
          setTimeout(() => {
            card.style.display = 'none';
          }, 300);
        }
      });
    });
  });

  // =========================================================================
  // 7. Project Details Modal Data & Controller
  // =========================================================================
  const projectModal = document.getElementById('projectModal');
  const modalBody = document.getElementById('modalBody');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const detailButtons = document.querySelectorAll('.btn-project-detail');

  const projectDetails = {
    sales: {
      title: 'Sales Management App',
      tag: 'Flutter / Dart / SQLite / Provider',
      image: 'assets/project_sales.jpg',
      overview: 'An end-to-end commercial mobile application designed to streamline daily sales operations, manage dynamic inventory catalogs, process invoice receipts, and analyze revenue trends for small to medium enterprises.',
      features: [
        'Real-time revenue metrics with interactive visual charts (FL Charts)',
        'Inventory stock tracking with threshold alerts for low inventory',
        'Customer ledger, credit management, and receipt generator',
        'Local SQLite storage enabling 100% offline functionality with cloud sync on reconnection',
        'Clean Provider state management pattern separating business logic from presentation'
      ],
      tech: ['Flutter SDK', 'Dart', 'SQLite', 'Provider', 'FL Charts', 'PDF Generator', 'Path Provider'],
      github: 'https://github.com/OWAIS-KHAAN',
      demo: '#'
    },
    food: {
      title: 'Food Delivery App',
      tag: 'Flutter / Dart / Firebase / Maps',
      image: 'assets/project_food.jpg',
      overview: 'A sleek, on-demand food ordering and restaurant discovery application. Built with high emphasis on 60fps micro-animations, real-time order tracking with GPS map trail simulation, and dynamic cart state management.',
      features: [
        'Live driver GPS location and delivery milestone tracking (Preparing, On The Way, Delivered)',
        'Dynamic cuisine categories (Pizza, Burgers, Asian, Desserts) with instant search filtering',
        'Interactive customizable meal items, special instructions, and add-ons',
        'Real-time cart calculation, voucher code engine, and delivery estimates',
        'Firebase Firestore integration for instant order synchronization and push alerts'
      ],
      tech: ['Flutter SDK', 'Dart', 'Google Maps API', 'Firebase Firestore', 'Firebase Auth', 'REST APIs', 'Shared Preferences'],
      github: 'https://github.com/OWAIS-KHAAN',
      demo: '#'
    },
    web: {
      title: 'Full Stack Web Applications',
      tag: 'Node.js / Express / MongoDB / HTML5 / CSS3 / JS',
      image: 'assets/project_web.jpg',
      overview: 'Enterprise-grade full stack web application architectures engineered with Node.js and Express RESTful services on top of MongoDB database collections, wrapped in a pixel-perfect, responsive vanilla web dashboard.',
      features: [
        'RESTful API architecture supporting full CRUD operations with structured validation',
        'Secure user authentication with bcrypt password hashing and JWT authorization tokens',
        'Admin dashboard tracking active users, API health, server requests, and transaction logs',
        'MongoDB Mongoose schema models optimized for fast index queries and relational references',
        'Modern, dark aesthetic UI with glassmorphism cards and full responsiveness on any device'
      ],
      tech: ['HTML5 & CSS3', 'JavaScript (ES6+)', 'Node.js', 'Express.js', 'MongoDB', 'Mongoose', 'JWT', 'REST APIs'],
      github: 'https://github.com/OWAIS-KHAAN',
      demo: '#'
    }
  };

  function openProjectModal(projectId) {
    const data = projectDetails[projectId];
    if (!data || !modalBody) return;

    modalBody.innerHTML = `
      <div style="margin-bottom: 20px;">
        <span class="project-badge-tag" style="position: static; display: inline-block; margin-bottom: 12px;">${data.tag}</span>
        <h2 style="font-size: 1.8rem; font-weight: 800; color: var(--text-primary);">${data.title}</h2>
      </div>

      <div style="border-radius: 14px; overflow: hidden; height: 260px; margin-bottom: 24px; background: #070a12;">
        <img src="${data.image}" alt="${data.title}" style="width: 100%; height: 100%; object-fit: cover;">
      </div>

      <div style="margin-bottom: 24px;">
        <h4 style="font-size: 1.1rem; color: var(--text-primary); margin-bottom: 8px;">Project Architecture</h4>
        <p style="color: var(--text-secondary); line-height: 1.7; font-size: 0.95rem;">${data.overview}</p>
      </div>

      <div style="margin-bottom: 24px;">
        <h4 style="font-size: 1.1rem; color: var(--text-primary); margin-bottom: 12px;">Key Engineering Highlights</h4>
        <ul style="list-style: none; display: flex; flex-direction: column; gap: 8px;">
          ${data.features.map(f => `
            <li style="display: flex; align-items: flex-start; gap: 10px; font-size: 0.9rem; color: var(--text-secondary);">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="var(--emerald-primary)" style="flex-shrink: 0; margin-top: 3px;"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
              <span>${f}</span>
            </li>
          `).join('')}
        </ul>
      </div>

      <div style="margin-bottom: 28px;">
        <h4 style="font-size: 1.1rem; color: var(--text-primary); margin-bottom: 10px;">Tech Stack</h4>
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          ${data.tech.map(t => `<span class="tech-tag">${t}</span>`).join('')}
        </div>
      </div>

      <div style="display: flex; gap: 14px; flex-wrap: wrap; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.08);">
        <a href="${data.github}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="flex: 1;">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/></svg>
          <span>View Source on GitHub</span>
        </a>
        <button class="btn btn-glass" onclick="document.getElementById('projectModal').classList.remove('open')" style="flex: 1;">
          <span>Close Preview</span>
        </button>
      </div>
    `;

    projectModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeProjectModal() {
    if (projectModal) {
      projectModal.classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  detailButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const projectId = btn.getAttribute('data-project');
      openProjectModal(projectId);
    });
  });

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeProjectModal);
  }

  if (projectModal) {
    projectModal.addEventListener('click', (e) => {
      if (e.target === projectModal) {
        closeProjectModal();
      }
    });
  }

  // Close modal on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && projectModal && projectModal.classList.contains('open')) {
      closeProjectModal();
    }
  });

  // =========================================================================
  // 8. Contact Form Handling
  // =========================================================================
  const contactForm = document.getElementById('contactForm');
  const formSubmitBtn = document.getElementById('formSubmitBtn');

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const nameInput = document.getElementById('formName');
      const emailInput = document.getElementById('formEmail');
      const subjectInput = document.getElementById('formSubject');
      const messageInput = document.getElementById('formMessage');

      const name = nameInput.value.trim();
      const email = emailInput.value.trim();
      const subject = subjectInput.value.trim();
      const message = messageInput.value.trim();

      // Basic Validation
      if (!name || !email || !subject || !message) {
        showToast('Please fill out all required fields.');
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        showToast('Please enter a valid email address.');
        emailInput.focus();
        return;
      }

      // Send directly to the portfolio database
      const originalBtnText = formSubmitBtn.innerHTML;
      formSubmitBtn.disabled = true;
      formSubmitBtn.innerHTML = `
        <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" style="animation: spin 1s infinite linear;">
          <circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle>
          <path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round"></path>
        </svg>
        <span>Sending Message...</span>
      `;

      fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message })
      })
        .then(async response => {
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || 'Could not send your message.');
          formSubmitBtn.disabled = false;
          formSubmitBtn.innerHTML = `
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
            <span>Message Sent!</span>
          `;
          showToast(`Thank you, ${name}! Your message has been delivered.`);
          contactForm.reset();
          setTimeout(() => { formSubmitBtn.innerHTML = originalBtnText; }, 3500);
        })
        .catch(error => {
          formSubmitBtn.disabled = false;
          formSubmitBtn.innerHTML = originalBtnText;
          showToast(error.message || 'Unable to send message. Please try WhatsApp.');
        });
    });
  }

  // =========================================================================
  // 9. Back to Top Button
  // =========================================================================
  const backToTopBtn = document.getElementById('backToTopBtn');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  }

  // =========================================================================
  // 10. Scroll Reveal Animations (IntersectionObserver)
  // =========================================================================
  const revealElements = document.querySelectorAll('.reveal-on-scroll');

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, {
      root: null,
      threshold: 0.12,
      rootMargin: '0px 0px -40px 0px'
    });

    revealElements.forEach(el => revealObserver.observe(el));
  } else {
    // Fallback if IntersectionObserver isn't supported
    revealElements.forEach(el => el.classList.add('revealed'));
  }

  // =========================================================================
  // 11. Current Year in Footer
  // =========================================================================
  const yearElement = document.getElementById('currentYear');
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  // PWA installation support
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
});
