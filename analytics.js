/**
 * analytics.js - site-wide measurement for speakwithkevin.com
 *
 * Loaded on every page from the shared shell in tools/build.py.
 *
 * 1. First-touch attribution. The first time someone arrives, remember where
 *    they came from (utm tags, referrer, landing page). The booking form sends
 *    this along, so the enquiry email and the HubSpot deal say how the person
 *    found the site. Kept in localStorage; if storage is blocked, the current
 *    visit is used instead.
 *
 * 2. Key events, sent to GA4 when it is installed (window.gtag exists):
 *      book_click        any click on a link to /book
 *      voice_note_click  any click to cv.chat (Carbon Voice)
 *      outbound_click    any other link that leaves the site
 *      generate_lead     fired by the /book form on a successful send
 *    If GA4 isn't installed, every call quietly does nothing.
 */
(function () {
  var KEY = "swk_first_touch";

  function currentTouch() {
    var p = new URLSearchParams(location.search);
    var ref = "";
    try {
      var r = document.referrer ? new URL(document.referrer) : null;
      if (r && r.hostname !== location.hostname) ref = r.hostname.replace(/^www\./, "");
    } catch (e) {}
    return {
      source: p.get("utm_source") || ref || "direct",
      medium: p.get("utm_medium") || (ref ? "referral" : "none"),
      campaign: p.get("utm_campaign") || "",
      landing: location.pathname,
      date: new Date().toISOString().slice(0, 10),
    };
  }

  var first = null;
  try {
    first = JSON.parse(localStorage.getItem(KEY) || "null");
  } catch (e) {}
  if (!first) {
    first = currentTouch();
    try {
      localStorage.setItem(KEY, JSON.stringify(first));
    } catch (e) {}
  }

  window.swkAttribution = function () {
    return {
      src_source: first.source + " / " + first.medium,
      src_campaign: first.campaign,
      src_landing: first.landing + " (" + first.date + ")",
    };
  };

  window.swkTrack = function (name, params) {
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
  };

  document.addEventListener(
    "click",
    function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!a) return;
      var url;
      try {
        url = new URL(a.href, location.href);
      } catch (err) {
        return;
      }
      var label = (a.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80);
      var from = location.pathname;

      if (url.hostname === location.hostname && /^\/book\/?$/.test(url.pathname)) {
        window.swkTrack("book_click", { link_text: label, page: from });
      } else if (/(^|\.)cv\.chat$/.test(url.hostname)) {
        window.swkTrack("voice_note_click", { link_text: label, page: from });
      } else if (/^https?:$/.test(url.protocol) && url.hostname !== location.hostname) {
        window.swkTrack("outbound_click", { link_url: url.href, link_text: label, page: from });
      }
    },
    true
  );
})();
