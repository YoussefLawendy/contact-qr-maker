"""Synthetic business-card lines. Train and test use different words, so test scores are on unseen names."""
import random

POOLS = {
 "first": "Youssef Ahmed Mona Omar Salma Karim Nada Hassan Farida Mostafa Laila Tarek John Maria David Sara Peter Emma Ali Noha Mark Hany Dina Amr Rana Michael Julia Khaled Heba Adam".split(),
 "last": "Lawendy Ibrahim Adel Fathy Nabil Mansour Saleh Girgis Kamel Fahmy Zaki Hegazy Smith Brown Garcia Miller Wilson Haddad Nassar Shaker Sami Magdy Roushdy Wagdy Botros Halim".split(),
 "level": ["", "", "Senior ", "Junior ", "Lead ", "Chief ", "Assistant ", "Executive "],
 "field": "Software Sales Marketing Data Product Project Finance HR Operations Network Cloud Security Design Business Account Quality Support Content Legal Procurement".split(),
 "role": "Engineer Manager Developer Specialist Consultant Designer Analyst Director Officer Coordinator Architect Representative Lead Accountant Administrator".split(),
 "brand": "Clouds Nile Delta Apex Horizon Vertex Cedar Orion Nova Pyramid Lotus Summit Atlas Falcon Zenith Bright Quantum Pixel Oasis Prime".split(),
 "kind": ["Integrated Solutions", "Technologies", "Group", "Systems", "Consulting", "Holding", "Trading", "Studios", "Logistics", "Industries", "LLC", "Co.", "Agency", "Labs"],
 "street": "Tahrir Makram Abbas Haram Nasr Gomhoreya Salah Mosadak Thawra Narges Lotus Academy Geziret Shehab".split(),
 "area": ["Maadi", "Nasr City", "Zamalek", "Dokki", "Heliopolis", "5th Settlement", "Sheikh Zayed", "Smouha", "Mohandessin", "New Cairo"],
 "city": ["Cairo", "Giza", "Alexandria", "Mansoura", "Dubai", "Riyadh"],
 "slogan": ["Your partner in growth", "Innovation that works", "Official Odoo Partner", "We build what matters", "Since 2015", "Think beyond", "Quality you can trust", "Scan to save contact", "Smart solutions", "Follow us"],
 "ar_first": "يوسف أحمد منى عمر سلمى كريم ندى حسن فريدة مصطفى ليلى طارق سارة علي نهى هاني دينا عمرو رنا خالد هبة مينا مريم بيتر".split(),
 "ar_last": "لاوندي إبراهيم عادل فتحي نبيل منصور صالح جرجس كامل فهمي زكي حجازي حداد نصار شاكر سامي مجدي رشدي وجدي بطرس حليم".split(),
 "ar_title": ["مهندس برمجيات", "مدير المبيعات", "مدير التسويق", "محلل بيانات", "مصمم جرافيك", "مدير المشروع", "أخصائي موارد بشرية", "محاسب أول", "مدير العمليات", "مستشار تقني", "مطور واجهات", "المدير التنفيذي"],
 "ar_company": ["شركة النيل للتكنولوجيا", "مجموعة الدلتا", "شركة الأهرام للتجارة", "حلول السحابة المتكاملة", "مؤسسة الأفق", "شركة اللوتس للمقاولات", "مجموعة القمة", "شركة نوفا للأنظمة"],
 "ar_address": ["١٤ شارع التحرير، الدقي", "مدينة نصر، القاهرة", "التجمع الخامس، القاهرة الجديدة", "شارع عباس العقاد", "المعادي، القاهرة", "سموحة، الإسكندرية", "الشيخ زايد، الجيزة", "مصر الجديدة"],
 "ar_slogan": ["شريكك في النجاح", "حلول ذكية", "منذ ٢٠١٥", "امسح لحفظ جهة الاتصال", "الجودة أولا", "تابعنا"],
}

def split(test):
    """Every third word is kept for testing only."""
    return {k: [w for i, w in enumerate(v) if (i % 3 == 0) == test] or v for k, v in POOLS.items()} | {"level": POOLS["level"]}

def digits(n): return "".join(random.choice("0123456789") for _ in range(n))

def text(role, p, ar):
    c = lambda k: random.choice(p[k])
    first, last = c("first"), c("last")
    if role == "name":
        s = f"{c('ar_first')} {c('ar_last')}" if ar else f"{first} {last}" if random.random() < .8 else f"{first} {c('first')} {last}"
        return s.upper() if random.random() < .1 else s
    if role == "title": return c("ar_title") if ar else f"{c('level')}{c('field')} {c('role')}"
    if role == "company": return c("ar_company") if ar else f"{c('brand')} {c('kind')}" if random.random() < .85 else c("brand")
    if role == "phone":
        n = "1" + random.choice("0125") + digits(8)
        return random.choice([f"+20{n}", f"+20 {n[:3]} {n[3:6]} {n[6:]}", f"0{n}", f"(+20) {n}", f"Mobile: 0{n}", f"T +971 {digits(2)} {digits(7)}"])
    domain = c("brand").lower() + random.choice(["-is", "", "tech", "group"]) + random.choice([".com", ".com.eg", ".net", ".io"])
    if role == "email": return random.choice([f"{first}.{last}@{domain}", f"{first[0]}{last}@{domain}", f"info@{domain}"]).lower()
    if role == "web": return random.choice([f"www.{domain}", domain, f"https://{domain}"])
    if role == "address": return c("ar_address") if ar else random.choice([f"{digits(2)} {c('street')} St., {c('area')}, {c('city')}", f"{c('area')}, {c('city')}, Egypt", f"Building {digits(3)}, {c('street')}, {c('area')}"])
    return c("ar_slogan") if ar else c("slogan")

# typical (height relative to the tallest line, vertical centre) on a card
LOOK = {"name": (1.0, .28), "title": (.58, .40), "company": (.62, .15), "phone": (.42, .60), "email": (.42, .70), "web": (.42, .78), "address": (.40, .87), "other": (.45, .92)}

def card(p, noise=True):
    ar = random.random() < .3
    roles = ["name"] + [r for r in ("title", "company", "phone", "email", "web", "address", "other") if random.random() < .75]
    flip = random.random() < .25  # contacts above the heading
    shift = random.uniform(.05, .5)
    lines = []
    for r in roles:
        h, y = LOOK[r]
        t = text(r, p, ar and r not in ("phone", "email", "web"))
        if noise and random.random() < .08 and len(t) > 4:  # reading mistakes
            i = random.randrange(len(t)); t = t[:i] + random.choice(["", " ", "l", "0", "."]) + t[i + 1:]
        y = 1 - y if flip else y
        lines.append({"role": r, "text": t, "h": max(.2, h + random.gauss(0, .1)), "y": min(1, max(0, y + random.gauss(0, .08))), "x": min(1, max(0, shift + random.gauss(0, .08)))})
    top = max(l["h"] for l in lines)
    for l in lines: l["h"] /= top
    return lines
