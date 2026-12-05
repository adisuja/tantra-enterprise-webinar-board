"""All links, domains and senders for the funnel map (card 39). Run on the Mac before a deploy:
    python3 tools/links_audit.py
It checks every link live (status, redirect, CRM page tag), reads tracked link clicks from the CRM, looks every domain
up on the Spamhaus Domain Block List, and writes src/links.js. Sender authentication (SPF, DKIM, DMARC) comes from the
real headers of mail that reached the jointantra.com inbox (D1 jointantra-mail), read with wrangler."""
import json, re, subprocess, datetime, collections
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
KEY = (Path.home() / ".config/tantra/keys/crm-mcp.key").read_text().strip()
BAD = "127.0.1."  # Spamhaus DBL answers 127.0.1.x for a listed domain

# Each link: (group, label, url, used in, how it is tracked: short | tag | utm | none | webinarjam | backend)
LINKS = [
  ("Webinar pages", "Registration page (main address)", "https://jointantra.com/", "LinkedIn posts, comments and DMs, cold invites, giveaway emails", "tag"),
  ("Webinar pages", "Registration page (old address)", "https://webinar.sellwithtantra.com/", "Older posts and links made before the move", "tag"),
  ("Webinar pages", "Survey thank-you", "https://jointantra.com/thank-you/", "After registering", "tag"),
  ("Webinar pages", "RevOps OS upsell", "https://jointantra.com/funnelos/", "After the survey; WhatsApp WA2 nudge", "tag"),
  ("Webinar pages", "Confirmation page", "https://jointantra.com/confirmation/", "After the upsell; join link fallback", "tag"),
  ("Webinar pages", "Confirmation page (old address)", "https://webinar.sellwithtantra.com/confirmation/", "Dodo checkout return address; CRM join link fallback", "tag"),
  ("Webinar pages", "Revenue Calculator", "https://jointantra.com/calculator/", "WebinarJam emails (3 days, bonuses); confirmation page", "tag"),
  ("Webinar pages", "Revenue Calculator (old address)", "https://webinar.sellwithtantra.com/calculator/", "CRM personal calculator field (ew_report_url), WhatsApp", "tag"),
  ("Webinar pages", "Replay page", "https://jointantra.com/recording/", "After the session", "tag"),
  ("Webinar pages", "Plans", "https://webinar.sellwithtantra.com/plans/", "Manual emails, proof pages (no copy on jointantra.com yet)", "tag"),
  ("Webinar pages", "Tantra plans", "https://jointantra.com/tantra-plans/", "Plans link on the new address", "tag"),
  ("Webinar pages", "Proof pages (5 industries)", "https://jointantra.com/due-diligence/", "Confirmation page, sales follow ups", "tag"),
  ("Webinar pages", "Privacy policy", "https://jointantra.com/privacy-policy/", "Registration form, SMS notice", "tag"),
  ("WebinarJam", "WebinarJam registration page", "https://event.webinarjam.com/7222k8/register/v888zgb7", "Backup only; our form registers people automatically", "webinarjam"),
  ("WebinarJam", "Personal live room link {LIVE_LINK}", "https://event.webinarjam.com/7222k8/go/live/0qqqr4bgixflfz", "Every WebinarJam email, WhatsApp, SMS, confirmation page", "webinarjam"),
  ("WebinarJam", "Personal replay link {REPLAY_LINK}", "https://event.webinarjam.com/7222k8/go/replay/0qqqr4bgixflfz", "Replay and bonus emails, WhatsApp", "webinarjam"),
  ("Bonuses", "Bonus hub (password TANTRA)", "https://bonuses.jointantra.com/", "WebinarJam replay email", "none"),
  ("Bonuses", "B2B RevOps Playbook", "https://bonuses.jointantra.com/playbook/", "WebinarJam bonus email", "none"),
  ("Bonuses", "AI Funnel Prompt Library", "https://bonuses.jointantra.com/library/", "WebinarJam bonus email", "none"),
  ("Bonuses", "Bonus hub (old address)", "https://bonuses.sellwithtantra.com/", "CRM bonus field (ew_bonus_url), SMS and WhatsApp bonus messages", "none"),
  ("Booking and sales", "AI RevOps Strategy Consultation (booking)", "https://crm.usetantra.com/book/tantra/ai-revops-strategy-consultation", "WebinarJam bonus and replay emails (utm_source=webinarjam_email), plans and proof pages, LinkedIn", "short"),
  ("Booking and sales", "Book a call short address", "https://jointantra.com/book/", "VSL and follow up sequences", "short"),
  ("Booking and sales", "1:1 call with Adithya (booking)", "https://crm.usetantra.com/book/adi/1-1-call-with-adithya", "Adithya's own invites", "short"),
  ("Booking and sales", "RevOps OS checkout (Dodo)", "https://checkout.dodopayments.com/buy/pdt_0NrT0uZn0wxHm3nE0KBY5?quantity=1&redirect_url=https%3A%2F%2Fwebinar.sellwithtantra.com%2Fconfirmation%2F", "Upsell page buy button (switched off)", "none"),
  ("Booking and sales", "Cyber Monday deals page", "https://monday.usetantra.com/", "Cyber Monday DMs and posts", "short"),
  ("Short links and redirects", "CRM tracked links (default host)", "https://go.usetantra.com/", "Every CRM sequence and the link builder", "short"),
  ("Short links and redirects", "CRM tracked links (jointantra.com host)", "https://go.jointantra.com/", "Giveaway DMs and emails", "short"),
  ("Short links and redirects", "Cyber Monday DM links", "https://webinar.sellwithtantra.com/go/cm-invite", "LinkedIn DMs (cm-invite, cm-tantra, cm-playbook, cm-webinar, cm-whatsapp, cm-cyber, cm-omni)", "short"),
  ("Short links and redirects", "Same links on the new address", "https://jointantra.com/go/cm-invite", "Not used yet; it forwards to the old address", "short"),
  ("Community and resources", "WhatsApp community", "https://chat.whatsapp.com/EsA4tmgYNN18P68vTt6plh", "WebinarJam 3 days email, confirmation page", "none"),
  ("Community and resources", "WhatsApp 1-to-1 (Tantra number)", "https://wa.me/14456227661", "Confirmation page: Get my personal link on WhatsApp", "none"),
  ("Community and resources", "AI revenue engine playbook", "https://jointantra.com/resources/ai-revenue-engine/", "Giveaway DMs and emails", "tag"),
  ("Community and resources", "Referral funnel", "https://hello.jointantra.com/", "Referral invites", "short"),
  ("Community and resources", "Free resources on GitHub Pages (13 pages)", "https://adisuja.github.io/tantra-revops/ai-sdr-system/", "LinkedIn team profile links (linkedin_organic_team_profiles)", "short"),
  ("Behind the scenes (not for people)", "Registration and survey intake", "https://webinar.sellwithtantra.com/api/register", "Registration form on both addresses", "backend"),
  ("Behind the scenes (not for people)", "WebinarJam webhook", "https://webinar.sellwithtantra.com/api/wj", "WebinarJam Custom Webhook: registered, attended, missed, replay, left early", "backend"),
  ("Behind the scenes (not for people)", "CRM webinar intake", "https://crm-api.usetantra.com/intake/webinar", "Site Worker forwards every registration and event", "backend"),
  ("Behind the scenes (not for people)", "WhatsApp incoming", "https://crm-api.usetantra.com/twilio/whatsapp", "Twilio forwards replies to the Tantra number", "backend"),
]

DOMAINS = [
  ("jointantra.com", "Main webinar site, bonuses (bonuses.), go.jointantra.com short links, referral (hello.), coaching (coaching.); WebinarJam sends as adi@jointantra.com; all @jointantra.com mail is received by the jointantra-mail Worker"),
  ("sellwithtantra.com", "Old webinar site (webinar.), old bonuses (bonuses.), /go/ and /l/ links; Brevo sends as adi@ and calls@; registration and WebinarJam webhooks still run here"),
  ("usetantra.com", "Product and CRM (crm., crm-api.), go.usetantra.com short links, monday. deals page; Google Workspace mail (adi@, conor@, scott@); notify.usetantra.com sends app emails"),
  ("growthclub.org", "Old Google Workspace: adi@growthclub.org still sends calendar invites; team@ sends proposal copies"),
  ("webinarjam.com", "WebinarJam: live room, replay and backup registration links"),
]

# Sending addresses: address, name shown, sends through, what it sends
SENDERS = [
  ("adi@jointantra.com", "WebinarJam (SendGrid), bounce domain sendwj346339.jointantra.com", "All 7 WebinarJam emails per webinar: confirmation, reminders, replay, bonuses"),
  ("adi@sellwithtantra.com", "Brevo (free plan, account growthcluborg@gmail.com)", "CRM post follow up emails, webinar emails (We are live now), giveaway emails, website message notices"),
  ("calls@sellwithtantra.com", "Brevo", "CRM booking confirmations (Confirmed: our call on ...)"),
  ("calls@notify.sellwithtantra.com", "Brevo (fallback sender in CRM email steps)", "Only when calls@ fails"),
  ("bookings@notify.usetantra.com", "Tantra app mail (Amazon SES), envelope send.notify.usetantra.com", "Booking notices to the host: new, moved, cancelled"),
  ("team@notify.usetantra.com", "Tantra app mail (Amazon SES)", "Team invites, daily digest, booking confirmations from the booking page"),
  ("engine@notify.usetantra.com", "Tantra app mail (Amazon SES)", "Ops alerts (OpsWatch) to adi@jointantra.com"),
  ("adi@usetantra.com", "Google Workspace and Tantra app mail", "Adithya's own mail, proposal copies"),
  ("conor@usetantra.com", "Google Workspace", "Sales call invites (AI RevOps Strategy Consultation)"),
  ("noreply@usetantra.com", "Clerk (sign in emails), envelope clkmail.usetantra.com", "Sign in codes and new device notices"),
  ("adi@growthclub.org", "Google Workspace", "Calendar invites for the 1:1 call with Adithya"),
  ("team@growthclub.org", "Tantra app mail (Amazon SES)", "Signed proposal copies"),
]


def http(url, headers=None, timeout=20):
    """Status, redirect target and body of one request (no redirects followed), through curl."""
    cmd = ["curl", "-s", "-m", str(timeout), "-A", "Mozilla/5.0 TantraLinkAudit", "-o", "/tmp/.la_body", "-w", "%{http_code} %{redirect_url}", url]
    for k, v in (headers or {}).items(): cmd[1:1] = ["-H", f"{k}: {v}"]
    out = subprocess.run(cmd, capture_output=True, text=True).stdout.split(" ", 1)
    code = int(out[0]) if out and out[0].isdigit() else 0
    loc = out[1].strip() if len(out) > 1 and out[1].strip() else None
    try: body = Path("/tmp/.la_body").read_text(errors="replace")
    except Exception: body = ""
    return code, loc, body


def reg_domain(host):
    parts = host.split(".")
    return ".".join(parts[-2:])


def dbl(domain):
    for _ in range(3):
        out = subprocess.run(["dig", "+short", domain + ".dbl.spamhaus.org"], capture_output=True, text=True).stdout.strip()
        if "127.255.255" not in out: return "listed" if BAD in out else "clean"
    return "unknown"


def main():
    # Tracked links from the CRM, grouped by destination without query string
    links = []
    for off in (0, 500, 1000):
        code, _, body = http(f"https://crm-api.usetantra.com/api/trk/links?limit=500&status=active&offset={off}", headers={"Authorization": "Bearer " + KEY}, timeout=60)
        d = json.loads(body) if code == 200 else {}
        page = d.get("links", d) if isinstance(d, dict) else d
        if not page: break
        links += page
        if len(page) < 500: break
    seen, clicks = set(), collections.defaultdict(lambda: {"links": 0, "raw": 0, "human": 0, "hosts": set()})
    for x in links:
        if x["id"] in seen: continue
        seen.add(x["id"])
        dest = re.sub(r"[?#].*", "", x.get("destination") or "").rstrip("/") + "/"
        c = x.get("clicks") or {}
        for key in {dest, "host:" + x["host"]}:
            a = clicks[key]; a["links"] += 1; a["raw"] += c.get("raw") or 0; a["human"] += c.get("human") or 0; a["hosts"].add(x["host"])
    doms = {}
    def dom_status(host):
        rd = reg_domain(host)
        if rd not in doms: doms[rd] = dbl(rd)
        return doms[rd]
    rows = []
    for group, label, url, used, how in LINKS:
        host = re.sub(r"^https?://([^/]+).*", r"\1", url)
        personal = "{" in label
        code, loc, body = (0, None, "") if how == "backend" or personal else http(url)
        tag = bool(re.search(r"t\.js|crm-api\.usetantra\.com/t", body))
        key = re.sub(r"[?#].*", "", url).rstrip("/") + "/"
        c = clicks.get("host:" + host) if how == "short" and url.rstrip("/").count("/") == 2 and host.startswith("go.") else clicks.get(key)
        hops = []
        if loc:
            hops.append(loc)
            nxt = loc
            for _ in range(3):
                if not nxt.startswith("http"): break
                c2, l2, _b = http(nxt)
                if not l2: break
                hops.append(l2); nxt = l2
        via = [re.sub(r"^https?://([^/]+).*", r"\1", h) for h in hops if h.startswith("http")]
        listed = [h for h in [host] + via if dom_status(h) == "listed"]
        if how == "backend": live = "Back end (not opened)"
        elif personal: live = "Personal link, one per person (not opened)"
        elif code == 200: live = "Live (200)"
        elif code in (301, 302, 307, 308): live = f"Redirects ({code}) to {re.sub(r'[?#].*', '', hops[-1])[:70]}"
        elif code == 404: live = "Missing (404)"
        else: live = f"Error ({code})"
        trk = []
        if c: trk.append(f"{c['links']} tracked link{'s' if c['links'] != 1 else ''}: {c['raw']} clicks, {c['human']} by people")
        if tag: trk.append("CRM page tag records visits")
        if how == "webinarjam": trk.append("WebinarJam records joins and replays (sent to the CRM by webhook)")
        if how == "backend": trk.append("Not a page")
        tracked = "Yes" if (c or tag or how == "webinarjam") else ("n/a" if how == "backend" else "No")
        if not trk: trk.append("Not tracked")
        flag = ""
        if reg_domain(host) in [reg_domain(h) for h in listed] and dom_status(host) == "listed": flag = "Domain on Spamhaus blocklist"
        elif listed: flag = "Redirects through a blocklisted domain"
        if "github.io" in host: flag = (flag + "; " if flag else "") + "GitHub Pages (move to jointantra.com)"
        if code == 404: flag = (flag + "; " if flag else "") + "Page missing"
        rows.append({"group": group, "label": label, "url": url, "used": used, "tracked": tracked, "tracking": "; ".join(trk), "live": live, "domain": reg_domain(host), "flag": flag})
        print(f"{tracked:4} {live[:24]:24} {flag[:40]:40} {url[:80]}")

    # Sender authentication from real received mail
    q = "select from_header, mail_from, subject, substr(raw, instr(raw,'Authentication-Results:'), 700) ar from messages where received_at > date('now','-30 day') order by received_at desc"
    out = subprocess.run(["npx", "wrangler", "d1", "execute", "jointantra-mail", "--remote", "--json", "--command", q],
                         cwd=Path.home() / "TANTRA-CRM/tools/jointantra-mail", capture_output=True, text=True).stdout
    mail = json.loads(out)[0]["results"]
    seen_auth = collections.defaultdict(lambda: collections.Counter())
    names_by = {}
    for x in mail:
        m = re.search(r"<([^>]+)>", x["from_header"] or ""); addr = (m.group(1) if m else "").lower()
        ar = re.sub(r"\s+", " ", x["ar"] or "")
        a = seen_auth[addr]; a["n"] += 1; latest = {}
        names = re.findall(r"^([^<]+)<", x["from_header"] or "")
        if (x.get("subject") or "").startswith("[TEST]"): names = []
        if names and "name" not in latest: latest["name"] = names[0].strip().strip('"')
        if names: names_by[addr] = names_by.get(addr) or names[0].strip().strip('"')
        for res, d in re.findall(r"dkim=(\w+) header\.d=([\w.-]+)", ar):
            if not d.endswith("amazonses.com") and not d == "google.com": a[f"dkim:{res}:{d}"] += 1
        for res in re.findall(r"(?<![.\w])dmarc=(\w+)", ar): a["dmarc:" + res] += 1
        mf = re.findall(r"spf=(\w+) \([^)]*\) smtp\.mailfrom", ar) or re.findall(r"spf=(\w+)[^;]*smtp\.mailfrom", ar)
        if mf: a["spf:" + mf[-1]] += 1
    def dns_txt(name):
        return subprocess.run(["dig", "+short", "TXT", name], capture_output=True, text=True).stdout
    senders = []
    for addr, via, what in SENDERS:
        dom = addr.split("@")[1]; rd = reg_domain(dom)
        a = seen_auth.get(addr, collections.Counter())
        def res(prefix):
            ks = {k.split(":")[1]: v for k, v in a.items() if k.startswith(prefix + ":")}
            if not ks: return "Not seen"
            return " / ".join(f"{k} {v}" for k, v in sorted(ks.items(), key=lambda kv: -kv[1]))
        dk = [k for k in a if k.startswith("dkim:")]
        dkim = "Not seen" if not dk else " / ".join(f"{k.split(':')[1]} ({k.split(':')[2]}) {a[k]}" for k in dk)
        dmarc_rec = re.findall(r'"(v=DMARC1[^"]*)"', dns_txt("_dmarc." + dom)) or re.findall(r'"(v=DMARC1[^"]*)"', dns_txt("_dmarc." + rd))
        pol = re.search(r"p=(\w+)", dmarc_rec[0]).group(1) if dmarc_rec else "missing"
        name = names_by.get(addr, "")
        bl = dom_status(dom)
        probs = []
        if bl == "listed": probs.append("Domain on Spamhaus blocklist: mail from it goes to spam")
        if not a.get("n"): probs.append("No mail from it reached our inbox in 30 days, so its headers are unchecked")
        if any(k.startswith("dkim:fail") for k in a) and not any(k.startswith("dkim:pass") for k in a): probs.append("DKIM fails")
        if a.get("dmarc:fail"): probs.append(f"DMARC failed on {a['dmarc:fail']} emails")
        if "Suja" in name: probs.append('Shows the name "Adi Suja": change it to Adithya Murali')
        if rd == "growthclub.org": probs.append("growthclub.org should not be used: move to usetantra.com or jointantra.com")
        if addr == "calls@notify.sellwithtantra.com":
            spf = re.findall(r'"(v=spf1[^"]*)"', dns_txt(dom))
            if not spf or "brevo" not in spf[0]: probs.append("SPF for notify.sellwithtantra.com does not allow Brevo")
        note = f"{a['spf:none']} copies used WebinarJam's own envelope (SPF none); DKIM still passes, so DMARC passes" if addr.endswith("@jointantra.com") and a.get("spf:none") else ""
        senders.append({"addr": addr, "name": name, "via": via, "what": what, "seen": a.get("n", 0), "spf": res("spf"), "dkim": dkim, "dmarc": res("dmarc"), "policy": pol, "blocklist": bl, "problem": "; ".join(probs) or "None", "note": note})
        print(addr, bl, pol, res("spf"), dkim, res("dmarc"), "|", "; ".join(probs))

    domains = []
    for d, use in DOMAINS:
        spf = re.findall(r'"(v=spf1[^"]*)"', dns_txt(d))
        dm = re.findall(r'"(v=DMARC1[^"]*)"', dns_txt("_dmarc." + d))
        domains.append({"domain": d, "use": use, "spf": spf[0] if spf else "none", "dmarc": (re.search(r"p=\w+", dm[0]).group(0) if dm else "none"), "blocklist": dom_status(d)})
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%-d %B %Y, %H:%M UTC")
    js = "// Written by tools/links_audit.py. Do not edit by hand: run it again.\n"
    js += f"export const LINKS_AS_OF = {json.dumps(now)};\n"
    js += "export const LINKS = " + json.dumps(rows, indent=1) + ";\n"
    js += "export const DOMAINS = " + json.dumps(domains, indent=1) + ";\n"
    js += "export const MAILERS = " + json.dumps(senders, indent=1) + ";\n"
    for bad in ("\u2014", "\u2013"):
        if bad in js: raise SystemExit("dash in links.js")
    (HERE / "src/links.js").write_text(js)
    print("wrote", HERE / "src/links.js", len(rows), "links", len(senders), "senders")


if __name__ == "__main__":
    main()
