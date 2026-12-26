/* Microsoft Store düğmeleri. Windows'ta Microsoft'un küçük kurucusu iner ve oyunu Store kurar; öbür cihazlarda Store sayfası açılır. */
if (/Windows NT/.test(navigator.userAgent)) document.querySelectorAll('[data-magaza]').forEach((a) => { a.href = 'https://get.microsoft.com/installer/download/9N66TZ8JCBMP'; });
