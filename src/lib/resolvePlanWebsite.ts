import type { RecommendCategory, RecommendedPlan } from "@/lib/api";

type LinkKind = "issuer" | "browse";

export type ResolvedPlanLink = {
  href: string;
  linkKind: LinkKind;
  label: string;
};


function rotationIndex(key: string, modulo: number): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) {
    h = (Math.imul(31, h) + key.charCodeAt(i)) | 0;
  }
  return Math.abs(h) % modulo;
}

function pickRotating(key: string, urls: readonly string[]): string {
  if (urls.length === 0) return "https://www.policybazaar.com/";
  return urls[rotationIndex(key, urls.length)] ?? urls[0];
}

const BROWSE_ROTATION: Record<RecommendCategory, readonly string[]> = {
  health: [
    "https://www.policybazaar.com/health-insurance/",
    "https://www.bankbazaar.com/insurance/health-insurance.html",
    "https://www.coverfox.com/health-insurance",
    "https://www.paisabazaar.com/health-insurance/",
    "https://www.acko.com/health-insurance/",
    "https://www.godigit.com/health-insurance",
  ],
  vehicle: [
    "https://www.policybazaar.com/motor-insurance/",
    "https://www.bankbazaar.com/insurance/car-insurance.html",
    "https://www.coverfox.com/car-insurance",
    "https://www.paisabazaar.com/motor-insurance/",
    "https://www.acko.com/car-insurance/",
    "https://www.icicilombard.com/motor-insurance/car-insurance",
    "https://www.hdfcergo.com/campaigns/car-insurance",
    "https://www.bajajallianz.com/motor-insurance.html",
  ],
  travel: [
    "https://www.policybazaar.com/travel-insurance/",
    "https://www.bankbazaar.com/insurance/travel-insurance.html",
    "https://www.coverfox.com/travel-insurance",
    "https://www.paisabazaar.com/travel-insurance/",
    "https://www.tataaig.com/travel-insurance",
    "https://www.icicilombard.com/travel-insurance",
  ],
  life: [
    "https://www.policybazaar.com/life-insurance/",
    "https://www.bankbazaar.com/insurance/life-insurance.html",
    "https://www.coverfox.com/life-insurance",
    "https://www.paisabazaar.com/life-insurance/",
    "https://www.hdfclife.com/",
    "https://www.iciciprulife.com/",
  ],
  personal: [
    "https://www.policybazaar.com/personal-loan/",
    "https://www.bankbazaar.com/personal-loan.html",
    "https://www.paisabazaar.com/personal-loan/",
    "https://www.bajajfinserv.in/loans/personal-loan",
  ],
  home: [
    "https://www.policybazaar.com/home-loan/",
    "https://www.bankbazaar.com/home-loan.html",
    "https://www.paisabazaar.com/home-loan/",
    "https://www.hdfc.com/home-loan",
  ],
};

const HEALTH_ISSUERS: { test: RegExp; url: string }[] = [
  { test: /niva\s*bupa|max\s*bupa/, url: "https://www.nivabupa.com/" },
  { test: /manipal\s*cigna|cigna\s*health/i, url: "https://www.manipalcigna.com/" },
  { test: /hdfc/i, url: "https://www.hdfcergo.com/health-insurance" },
  { test: /icici/i, url: "https://www.icicilombard.com/health-insurance" },
  { test: /star\s*health/i, url: "https://www.starhealth.in/" },
  { test: /care\s*health|religare/i, url: "https://www.careinsurance.com/" },
  { test: /\backo\b/i, url: "https://www.acko.com/health-insurance/" },
  { test: /\bdigit\b|go\s*digit/i, url: "https://www.godigit.com/health-insurance" },
  { test: /bajaj\s*allianz/i, url: "https://www.bajajallianz.com/health-insurance.html" },
  { test: /tata\s*aig/i, url: "https://www.tataaig.com/health-insurance" },
  { test: /sbi\s*general/i, url: "https://www.sbigeneral.in/health-insurance" },
  { test: /aditya\s*birla|birla\s*health/i, url: "https://healthinsurance.adityabirlacapital.com/" },
  { test: /reliance\s*general/i, url: "https://www.reliancegeneral.co.in/Insurance/Health-Insurance.aspx" },
  { test: /royal\s*sundaram/i, url: "https://www.royalsundaram.in/health-insurance.aspx" },
  { test: /chola(?:mandalam)?|chola\s*ms/i, url: "https://www.cholainsurance.com/individual/health-insurance" },
  { test: /iffco\s*tokio/i, url: "https://www.iffcotokio.co.in/health-insurance" },
  { test: /future\s*generali/i, url: "https://general.futuregenerali.in/buy-health-insurance-online" },
  { test: /edelweiss/i, url: "https://www.edelweissinsurance.com/health-insurance" },
  { test: /kotak\s*general/i, url: "https://www.kotakgeneralinsurance.com/health-insurance" },
  { test: /liberty\s*general/i, url: "https://www.libertyinsurance.in/health-insurance" },
  { test: /magma/i, url: "https://www.magmahdi.com/" },
  { test: /united\s*india/i, url: "https://www.uiic.co.in/" },
  { test: /new\s*india/i, url: "https://www.newindia.co.in/" },
  { test: /oriental\s*insurance/i, url: "https://orientalinsurance.org.in/" },
  { test: /national\s*insurance/i, url: "https://nationalinsurance.nic.co.in/" },
];

const VEHICLE_ISSUERS: { test: RegExp; url: string }[] = [
  { test: /hdfc/i, url: "https://www.hdfcergo.com/campaigns/car-insurance" },
  { test: /icici/i, url: "https://www.icicilombard.com/motor-insurance/car-insurance" },
  { test: /bajaj\s*allianz/i, url: "https://www.bajajallianz.com/motor-insurance.html" },
  { test: /tata\s*aig/i, url: "https://www.tataaig.com/car-insurance" },
  { test: /\backo\b/i, url: "https://www.acko.com/car-insurance/" },
  { test: /\bdigit\b|go\s*digit/i, url: "https://www.godigit.com/car-insurance" },
  { test: /sbi\s*general/i, url: "https://www.sbigeneral.in/motor-insurance" },
  { test: /reliance\s*general/i, url: "https://www.reliancegeneral.co.in/Insurance/Motor-Insurance.aspx" },
  { test: /kotak\s*general/i, url: "https://www.kotakgeneralinsurance.com/car-insurance" },
  { test: /royal\s*sundaram/i, url: "https://www.royalsundaram.in/motor-insurance.aspx" },
  { test: /chola(?:mandalam)?/i, url: "https://www.cholainsurance.com/individual/motor-insurance" },
  { test: /iffco\s*tokio/i, url: "https://www.iffcotokio.co.in/motor-insurance" },
  { test: /united\s*india/i, url: "https://www.uiic.co.in/" },
  { test: /new\s*india/i, url: "https://www.newindia.co.in/" },
];

const TRAVEL_ISSUERS: { test: RegExp; url: string }[] = [
  { test: /tata\s*aig/i, url: "https://www.tataaig.com/travel-insurance" },
  { test: /icici/i, url: "https://www.icicilombard.com/travel-insurance" },
  { test: /hdfc/i, url: "https://www.hdfcergo.com/travel-insurance" },
  { test: /bajaj\s*allianz/i, url: "https://www.bajajallianz.com/travel-insurance.html" },
  { test: /reliance/i, url: "https://www.reliancegeneral.co.in/Insurance/Travel-Insurance.aspx" },
  { test: /\backo\b/i, url: "https://www.acko.com/travel-insurance/" },
  { test: /\bdigit\b/i, url: "https://www.godigit.com/travel-insurance" },
  { test: /sbi\s*general/i, url: "https://www.sbigeneral.in/travel-insurance" },
  { test: /care\s*health|care\b/i, url: "https://www.careinsurance.com/travel-insurance" },
  { test: /star\s*health/i, url: "https://www.starhealth.in/travel-insurance" },
];

const LIFE_ISSUERS: { test: RegExp; url: string }[] = [
  { test: /hdfc\s*life/i, url: "https://www.hdfclife.com/" },
  { test: /icici\s*pru|icici\s*prudential/i, url: "https://www.iciciprulife.com/" },
  { test: /sbi\s*life/i, url: "https://www.sbilife.co.in/" },
  { test: /lic\b/i, url: "https://licindia.in/" },
  { test: /max\s*life/i, url: "https://www.maxlifeinsurance.com/" },
  { test: /bajaj\s*allianz\s*life/i, url: "https://www.bajajallianzlife.com/" },
  { test: /tata\s*aia/i, url: "https://www.tataaia.com/" },
  { test: /aditya\s*birla\s*sun\s*life|birla\s*sun/i, url: "https://lifeinsurance.adityabirlacapital.com/" },
  { test: /kotak\s*life/i, url: "https://www.kotaklife.com/" },
  { test: /pnb\s*metlife|metlife/i, url: "https://www.pnbmetlife.com/" },
  { test: /canara\s*hsbc/i, url: "https://www.canarahsbclife.com/" },
];

const PERSONAL_LENDERS: { test: RegExp; url: string }[] = [
  { test: /hdfc/i, url: "https://www.hdfcbank.com/personal-loan" },
  { test: /icici/i, url: "https://www.icicibank.com/personal-loan" },
  { test: /axis/i, url: "https://www.axisbank.com/retail/loans/personal-loan" },
  { test: /\bsbi\b|state\s*bank/i, url: "https://sbi.co.in/web/personal-banking/loans/personal-loan" },
  { test: /kotak/i, url: "https://www.kotak.com/en/personal-banking/loans/personal-loan.html" },
  { test: /bajaj\s*finserv|bajaj\s*f/i, url: "https://www.bajajfinserv.in/loans/personal-loan" },
  { test: /tata\s*capital/i, url: "https://www.tatacapital.com/personal-loan.html" },
  { test: /idfc\s*first|idfc/i, url: "https://www.idfcfirstbank.com/personal-banking/loans/personal-loan" },
  { test: /indusind/i, url: "https://www.indusind.com/in/en/personal/loans/personal-loan.html" },
  { test: /yes\s*bank/i, url: "https://www.yesbank.in/personal-banking/yes-individual/loans/personal-loan" },
  { test: /federal/i, url: "https://www.federalbank.co.in/personal-loan" },
];

const HOME_LENDERS: { test: RegExp; url: string }[] = [
  { test: /hdfc/i, url: "https://www.hdfcbank.com/personal/home-loan" },
  { test: /icici/i, url: "https://www.icicibank.com/personal-banking/loans/home-loan" },
  { test: /axis/i, url: "https://www.axisbank.com/retail/loans/home-loan" },
  { test: /\bsbi\b|state\s*bank/i, url: "https://homeloans.sbi/" },
  { test: /kotak/i, url: "https://www.kotak.com/en/personal-banking/loans/home-loan.html" },
  { test: /lic\s*hfl|lic\s*housing/i, url: "https://www.lichousing.com/" },
  { test: /pnb\s*housing/i, url: "https://www.pnbhousing.com/" },
  { test: /tata\s*capital/i, url: "https://www.tatacapital.com/home-loan.html" },
  { test: /idfc\s*first|idfc/i, url: "https://www.idfcfirstbank.com/personal-banking/loans/home-loan" },
];

function isInsurerCategory(c: RecommendCategory): boolean {
  return c === "health" || c === "vehicle" || c === "travel" || c === "life";
}

function browseLabel(category: RecommendCategory): string {
  return isInsurerCategory(category) ? "Browse insurers" : "Browse lenders";
}

function brandLabel(category: RecommendCategory): string {
  return isInsurerCategory(category) ? "Go to insurer site" : "Go to lender site";
}

function issuerTableForCategory(category: RecommendCategory): { test: RegExp; url: string }[] {
  switch (category) {
    case "health":
      return HEALTH_ISSUERS;
    case "vehicle":
      return VEHICLE_ISSUERS;
    case "travel":
      return TRAVEL_ISSUERS;
    case "life":
      return LIFE_ISSUERS;
    case "personal":
      return PERSONAL_LENDERS;
    case "home":
      return HOME_LENDERS;
    default:
      return [];
  }
}





export function resolvePlanWebsite(plan: RecommendedPlan): ResolvedPlanLink {
  const direct = plan.productUrl?.trim();
  if (direct?.startsWith("https://")) {
    try {
      const u = new URL(direct);
      if (u.protocol === "https:") {
        return { href: u.href, linkKind: "issuer", label: "Go to official page" };
      }
    } catch {
      
    }
  }

  const haystack = `${plan.name} ${plan.id}`.toLowerCase();
  const table = issuerTableForCategory(plan.category);

  for (const row of table) {
    if (row.test.test(haystack)) {
      return { href: row.url, linkKind: "issuer", label: brandLabel(plan.category) };
    }
  }

  const href = pickRotating(plan.id, BROWSE_ROTATION[plan.category]);
  return { href, linkKind: "browse", label: browseLabel(plan.category) };
}
