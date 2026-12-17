/* =========================================================
   富士見湯「妖怪湯けむり譚」
   ========================================================= */
(() => {
    'use strict';

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // スマホ・タブレット：SVGの揺らぎフィルターは端末に重いので、軽い表現に切り替える
    const liteMotion = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
    const root = document.documentElement;
    const header = document.getElementById('header');

    /* ---------------------------------------------------------
       1. オープニング：湯けむりが晴れて、タイトルがディゾルブで現れる
       --------------------------------------------------------- */
    const heroImg = document.querySelector('.hero__bg img');
    const heroTitle = document.querySelector('.hero__title');
    const steamMap = document.getElementById('steam-map');
    const steamNoise = document.getElementById('steam-noise');

    // タイトル画像を「湯けむりの揺らぎ」でほどけた状態から、くっきりした状態へ
    const dissolveTitle = () => {
        if (reduceMotion || liteMotion || !steamMap || !heroTitle) return;
        const duration = 2600;
        const from = 90;
        let start = null;
        heroTitle.classList.add('is-dissolving');

        const tick = (now) => {
            if (start === null) start = now;
            const t = Math.min((now - start) / duration, 1);
            const ease = 1 - Math.pow(1 - t, 3);
            steamMap.setAttribute('scale', (from * (1 - ease)).toFixed(2));
            steamNoise.setAttribute('baseFrequency', `${(0.012 + 0.01 * (1 - ease)).toFixed(4)} ${(0.02 + 0.015 * (1 - ease)).toFixed(4)}`);
            if (t < 1) {
                requestAnimationFrame(tick);
            } else {
                // 終わったらフィルターを外して軽くする
                heroTitle.classList.remove('is-dissolving');
            }
        };
        requestAnimationFrame(tick);
    };

    /* ---------------------------------------------------------
       0. 開催終了のお知らせ：湯けむりの中から現れ、
          タップ・スクロール・キー操作で湯けむりと一緒にほどけて本編へ
       --------------------------------------------------------- */
    const endedEl = document.getElementById('ended');
    let endedOpen = !!endedEl && !endedEl.hidden;
    let openingReady = false;

    if (endedOpen) {
        const endedMap = document.getElementById('ended-map');
        const endedNoise = document.getElementById('ended-noise');
        const endedBtn = document.getElementById('ended-enter');
        let leaving = false;

        // 湯けむりの揺らぎ：from → to へ変化させる
        const dissolve = (from, to, duration, done) => {
            if (reduceMotion || liteMotion || !endedMap) { if (done) done(); return; }
            endedEl.classList.add('is-dissolving');
            let t0 = null;
            const tick = (now) => {
                if (t0 === null) t0 = now;
                const t = Math.min((now - t0) / duration, 1);
                const e = 1 - Math.pow(1 - t, 3);
                const v = from + (to - from) * e;
                endedMap.setAttribute('scale', v.toFixed(2));
                const k = Math.min(v / 90, 1);
                endedNoise.setAttribute('baseFrequency', `${(0.012 + 0.01 * k).toFixed(4)} ${(0.02 + 0.015 * k).toFixed(4)}`);
                if (t < 1) requestAnimationFrame(tick);
                else {
                    if (to === 0) endedEl.classList.remove('is-dissolving');
                    if (done) done();
                }
            };
            requestAnimationFrame(tick);
        };

        if (liteMotion) endedEl.classList.add('is-lite');

        // 現れる
        requestAnimationFrame(() => {
            endedEl.classList.add('is-shown');
            dissolve(90, 0, 2400);
        });
        endedEl.focus({ preventScroll: true });

        const leave = () => {
            if (leaving) return;
            leaving = true;
            try { sessionStorage.setItem('endedSeen', '1'); } catch (e) { }
            window.scrollTo(0, 0);
            endedEl.classList.add('is-leaving');
            dissolve(0, 110, 1100);

            // 湯けむりが晴れ始めたら本編のオープニングを始める
            setTimeout(() => {
                endedOpen = false;
                root.classList.remove('has-ended');
                if (openingReady) startOpening();
            }, reduceMotion ? 0 : liteMotion ? 950 : 700); // スマホは重なりを減らすため、お知らせが消えてから

            setTimeout(() => {
                endedEl.hidden = true;
                endedEl.remove();
            }, reduceMotion ? 50 : liteMotion ? 950 : 1600);
        };

        endedEl.addEventListener('click', (e) => {
            const link = e.target.closest('a');
            if (link && !link.hasAttribute('data-ended-enter')) return; // SNSはそのまま新しいタブで開く
            e.preventDefault();
            leave();
        });
        endedEl.addEventListener('wheel', (e) => { if (e.deltaY > 4) leave(); }, { passive: true });

        let touchY = null;
        endedEl.addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
        endedEl.addEventListener('touchmove', (e) => {
            if (touchY !== null && touchY - e.touches[0].clientY > 30) leave();
        }, { passive: true });

        document.addEventListener('keydown', (e) => {
            if (!endedOpen) return;
            // SNSリンクにフォーカスがあるときのEnterは、リンクを開く
            if (e.key === 'Enter' && document.activeElement.matches('.ended__qr:not([data-ended-enter])')) return;
            if (['Enter', ' ', 'ArrowDown', 'PageDown', 'Escape'].includes(e.key)) {
                e.preventDefault();
                leave();
            } else if (e.key === 'Tab') {
                // お知らせが出ている間は、お知らせの中だけをTabで移動する
                const items = [...endedEl.querySelectorAll('a, button')];
                const i = items.indexOf(document.activeElement);
                e.preventDefault();
                const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i + 1) % items.length;
                items[next].focus();
            }
        });
    }

    let started = false;
    const requestOpening = () => {
        openingReady = true;
        if (!endedOpen) startOpening();
    };
    const startOpening = () => {
        if (started) return;
        started = true;
        requestAnimationFrame(() => {
            root.classList.add('is-loaded');
            setTimeout(dissolveTitle, 300);
        });
    };

    if (heroImg && !heroImg.complete) {
        heroImg.addEventListener('load', requestOpening, { once: true });
        heroImg.addEventListener('error', requestOpening, { once: true });
        setTimeout(requestOpening, 2500); // 通信が遅くても待たせすぎない
    } else {
        requestOpening();
    }

    /* ---------------------------------------------------------
       2. 見出しを1文字ずつに分けて、ディゾルブで表示
       --------------------------------------------------------- */
    const splitChars = (el) => {
        const label = el.textContent.trim();
        let i = 0;
        const walk = (node) => {
            [...node.childNodes].forEach((child) => {
                if (child.nodeType === Node.TEXT_NODE) {
                    const frag = document.createDocumentFragment();
                    [...child.textContent].forEach((ch) => {
                        if (ch.trim() === '') {
                            frag.append(ch);
                            return;
                        }
                        const span = document.createElement('span');
                        span.className = 'char';
                        span.style.setProperty('--i', i++);
                        span.setAttribute('aria-hidden', 'true');
                        span.textContent = ch;
                        frag.append(span);
                    });
                    child.replaceWith(frag);
                } else if (child.nodeType === Node.ELEMENT_NODE) {
                    walk(child);
                }
            });
        };
        walk(el);
        el.setAttribute('aria-label', label); // 読み上げは1文として
    };

    document.querySelectorAll('[data-dissolve]').forEach(splitChars);

    /* ---------------------------------------------------------
       3. スクロールで表示（見出し・カードなど）
       --------------------------------------------------------- */
    // 同じ親の中の要素は少しずつ遅らせて出す
    const groups = new Map();
    document.querySelectorAll('[data-reveal]').forEach((el) => {
        const parent = el.parentElement;
        const n = groups.get(parent) || 0;
        el.style.setProperty('--d', n);
        groups.set(parent, n + 1);
    });

    const targets = document.querySelectorAll('[data-reveal], [data-dissolve], .sec-head');
    if ('IntersectionObserver' in window && !reduceMotion) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-in');
                    io.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
        targets.forEach((el) => io.observe(el));
    } else {
        targets.forEach((el) => el.classList.add('is-in'));
    }

    // 絵巻物のように広がる写真：切り抜かれている間は「見えていない」扱いになるため、親要素で判定する
    const unrolls = document.querySelectorAll('[data-unroll]');
    if ('IntersectionObserver' in window && !reduceMotion) {
        const unrollIo = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.querySelectorAll(':scope > [data-unroll]').forEach((el) => el.classList.add('is-in'));
                unrollIo.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -12% 0px', threshold: 0.1 });
        new Set([...unrolls].map((el) => el.parentElement)).forEach((parent) => unrollIo.observe(parent));
    } else {
        unrolls.forEach((el) => el.classList.add('is-in'));
    }

    /* ---------------------------------------------------------
       4. ヘッダー：下にスクロールで隠れ、上に戻すと出てくる
       5. 上へ戻るボタン
       6. 飾りのゆるいパララックス
       --------------------------------------------------------- */
    const toTop = document.getElementById('to-top');
    const parallaxEls = reduceMotion ? [] : [...document.querySelectorAll('[data-parallax], [data-drift]')];
    let lastY = window.scrollY;
    let ticking = false;

    const onScroll = () => {
        const y = window.scrollY;
        const goingDown = y > lastY;

        if (!document.body.classList.contains('is-menu-open')) {
            header.classList.toggle('is-hidden', goingDown && y > 400);
        }
        header.classList.toggle('is-scrolled', y > 10);
        toTop.classList.toggle('is-shown', y > window.innerHeight * 0.8);

        parallaxEls.forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.bottom < -200 || rect.top > window.innerHeight + 200) return;
            const speed = parseFloat(el.dataset.parallax) || 0;
            const drift = parseFloat(el.dataset.drift) || 0; // 横に流れる（絵巻物を送るように）
            const center = rect.top + rect.height / 2 - window.innerHeight / 2;
            el.style.translate = `${(center * drift).toFixed(1)}px ${(center * speed).toFixed(1)}px`;
        });

        lastY = y;
        ticking = false;
    };

    window.addEventListener('scroll', () => {
        if (!ticking) {
            requestAnimationFrame(onScroll);
            ticking = true;
        }
    }, { passive: true });
    onScroll();

    /* ---------------------------------------------------------
       7. 今いる章をナビで示す
       --------------------------------------------------------- */
    const navLinks = [...document.querySelectorAll('.nav-list a')];
    const navTargets = navLinks
        .map((a) => document.querySelector(a.getAttribute('href')))
        .filter(Boolean);

    const setCurrent = (id) => {
        navLinks.forEach((a) => {
            const on = a.getAttribute('href') === id;
            a.classList.toggle('is-current', on);
            if (on) a.setAttribute('aria-current', 'location');
            else a.removeAttribute('aria-current');
        });
    };

    if ('IntersectionObserver' in window && navTargets.length) {
        const navIo = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                setCurrent(`#${entry.target.id}`);
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        navTargets.forEach((el) => navIo.observe(el));

        // フッターは背が低く画面中央まで上がってこないので、最下部に着いたら「昨年度」を現在地にする
        const footerLink = navLinks.find((a) => a.getAttribute('href') === '#footer');
        if (footerLink) {
            let atBottom = false;
            const checkBottom = () => {
                const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
                if (bottom && !atBottom) setCurrent('#footer');
                atBottom = bottom;
            };
            window.addEventListener('scroll', checkBottom, { passive: true });
            checkBottom();
        }
    }

    /* 「昨年度」へ飛んだら、昨年度サイトへのリンクを光らせて場所を知らせる */
    const lastYearLink = document.querySelector('.footer__links a[href*="yuzunoko"]');
    if (lastYearLink) {
        document.querySelectorAll('a[href="#footer"]').forEach((a) => {
            a.addEventListener('click', () => {
                lastYearLink.classList.remove('is-spotlight');
                setTimeout(() => {
                    void lastYearLink.offsetWidth;
                    lastYearLink.classList.add('is-spotlight');
                }, reduceMotion ? 0 : 700);
            });
        });
        lastYearLink.addEventListener('animationend', () => lastYearLink.classList.remove('is-spotlight'));
    }

    /* ---------------------------------------------------------
       お品書きの拡大表示（ライトボックス）
       --------------------------------------------------------- */
    const lightbox = document.getElementById('lightbox');
    if (lightbox) {
        const lbStage = document.getElementById('lightbox-stage');
        const lbImg = document.getElementById('lightbox-img');
        const lbClose = document.getElementById('lightbox-close');
        let lbTrigger = null;

        const openLightbox = (trigger) => {
            lbTrigger = trigger;
            const thumb = trigger.querySelector('img');
            lbImg.src = trigger.dataset.lightbox || thumb.currentSrc || thumb.src;
            lbImg.alt = thumb.alt;
            lightbox.classList.remove('is-zoomed');
            if (typeof lightbox.showModal === 'function') lightbox.showModal();
            else lightbox.setAttribute('open', '');
            document.body.classList.add('is-lightbox-open');
            requestAnimationFrame(() => lightbox.classList.add('is-open'));
            lbClose.focus({ preventScroll: true });
        };

        const closeLightbox = () => {
            if (!lightbox.open) return;
            lightbox.classList.remove('is-open');
            const done = () => {
                if (typeof lightbox.close === 'function') lightbox.close();
                else lightbox.removeAttribute('open');
                lightbox.classList.remove('is-zoomed');
                document.body.classList.remove('is-lightbox-open');
                if (lbTrigger) lbTrigger.focus({ preventScroll: true });
            };
            if (reduceMotion) done();
            else setTimeout(done, 300);
        };

        document.querySelectorAll('[data-lightbox]').forEach((btn) => {
            btn.addEventListener('click', () => openLightbox(btn));
        });
        lbClose.addEventListener('click', closeLightbox);

        // Esc キー：フェードアウトしてから閉じる
        lightbox.addEventListener('cancel', (e) => {
            e.preventDefault();
            closeLightbox();
        });

        // 画像の外側をタップしたら閉じる
        lbStage.addEventListener('click', (e) => {
            if (e.target === lbStage) closeLightbox();
        });

        // 画像をタップ：押した場所を中心に拡大／もう一度で元に戻す
        lbImg.addEventListener('click', (e) => {
            const rect = lbImg.getBoundingClientRect();
            const rx = (e.clientX - rect.left) / rect.width;
            const ry = (e.clientY - rect.top) / rect.height;
            const zoomed = lightbox.classList.toggle('is-zoomed');
            if (zoomed) {
                requestAnimationFrame(() => {
                    lbStage.scrollLeft = lbImg.offsetWidth * rx - lbStage.clientWidth / 2;
                    lbStage.scrollTop = lbImg.offsetHeight * ry - lbStage.clientHeight / 2;
                });
            }
        });
    }

    /* ---------------------------------------------------------
       8. スマホメニュー
       --------------------------------------------------------- */
    const menuBtn = document.getElementById('menu-btn');
    const menu = document.getElementById('menu');
    const menuLabel = menuBtn.querySelector('.menu-btn__label');

    const openMenu = () => {
        menu.hidden = false;
        requestAnimationFrame(() => menu.classList.add('is-open'));
        menuBtn.setAttribute('aria-expanded', 'true');
        menuLabel.textContent = 'CLOSE';
        document.body.classList.add('is-menu-open');
        header.classList.remove('is-hidden');
        menu.querySelector('a').focus({ preventScroll: true });
    };

    const closeMenu = (returnFocus = true) => {
        menu.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuLabel.textContent = 'MENU';
        document.body.classList.remove('is-menu-open');
        const hide = () => { if (!menu.classList.contains('is-open')) menu.hidden = true; };
        if (reduceMotion) hide();
        else menu.addEventListener('transitionend', hide, { once: true });
        if (returnFocus) menuBtn.focus();
    };

    menuBtn.addEventListener('click', () => {
        menuBtn.getAttribute('aria-expanded') === 'true' ? closeMenu() : openMenu();
    });

    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => closeMenu(false)));

    document.addEventListener('keydown', (e) => {
        if (menuBtn.getAttribute('aria-expanded') !== 'true') return;
        if (e.key === 'Escape') {
            closeMenu();
            return;
        }
        // メニューを開いている間はフォーカスを中に閉じ込める
        if (e.key === 'Tab') {
            const items = [menuBtn, ...menu.querySelectorAll('a')];
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    });

    // PC幅に戻ったら閉じる
    window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => {
        if (e.matches && menuBtn.getAttribute('aria-expanded') === 'true') closeMenu(false);
    });

    /* ---------------------------------------------------------
       9. 開催日のカードに「本日」を付ける
       --------------------------------------------------------- */
    const pad = (n) => String(n).padStart(2, '0');
    const now = new Date();
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    document.querySelectorAll('.day[data-date]').forEach((day) => {
        if (day.dataset.date === today && !day.classList.contains('day--off')) {
            day.classList.add('is-today');
        }
    });
})();
