import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Camera, ExternalLink } from "lucide-react";

export const metadata: Metadata = {
  title: "Image credits — SmartWaste",
  description: "Photo credits and licenses for the waste category images used on SmartWaste.",
};

const CREDITS = [
  {
    category: "Home hero",
    title: "Worker taking trash out, Greenville",
    author: "Rawpixel (public domain)",
    license: "CC0 1.0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    source: "https://www.rawpixel.com/image/9658935/image-person-public-domain-works",
    image: "/hero-collection.webp",
    alt: "Waste collection worker in a hi-vis green uniform moving recycling carts beside a collection truck",
  },
  {
    category: "Plastic Waste",
    title: "Bales of PET bottles closeup",
    author: "Grendelkhan",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    source: "https://commons.wikimedia.org/wiki/File:Bales_of_PET_bottles_closeup.jpg",
    image: "/categories/plastic.jpg",
    alt: "Bales of compressed PET bottles at a recycling facility",
  },
  {
    category: "Organic & Food Waste",
    title: "A small portion for compost",
    author: "BogTar201213",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    source: "https://commons.wikimedia.org/wiki/File:A_small_portion_for_compost.jpg",
    image: "/categories/organic.jpg",
    alt: "Apple peels and fruit scraps collected for composting",
  },
  {
    category: "Metal & Aluminum",
    title: "Aluminium for recycling",
    author: "Mauro Cateb",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    source: "https://commons.wikimedia.org/wiki/File:Aluminium_for_recycling.jpg",
    image: "/categories/metal.jpg",
    alt: "Shredded aluminium cans and metal pieces ready for recycling",
  },
  {
    category: "Glass Waste",
    title: "Recycled Glass at Wind Turbine in Sunset Park 01",
    author: "CaptJayRuffins",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    source:
      "https://commons.wikimedia.org/wiki/File:Recycled_Glass_at_Wind_Turbine_in_Sunset_Park_01.jpg",
    image: "/categories/glass.jpg",
    alt: "Mixed clear, green and blue recycled glass cullet",
  },
  {
    category: "Paper & Cardboard",
    title: "Cardboard stacked for recycling pick up in Kuala Lumpur, Malaysia",
    author: "Marek Ślusarczyk (Tupungato)",
    license: "CC BY 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
    source:
      "https://commons.wikimedia.org/wiki/File:57_Cardboard_stacked_for_recycling_pick_up_in_Kuala_Lumpur,_Malaysia_-_free_photo_with_attribution_(Creative_Commons).jpg",
    image: "/categories/paper.jpg",
    alt: "Flattened cardboard boxes stacked for recycling",
  },
  {
    category: "E-Waste",
    title: "Old keyboards",
    author: "Zinneke",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    source: "https://commons.wikimedia.org/wiki/File:0ld_keyboards.JPG",
    image: "/categories/ewaste.jpg",
    alt: "Pile of old computer keyboards and a mouse collected as e-waste",
  },
];

export default function ImageCreditsPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
      <span className="inline-flex items-center gap-2 rounded-full border border-[#0F6B46]/20 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#0F6B46]">
        <Camera className="h-3.5 w-3.5" /> Image credits
      </span>
      <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl">
        Real photos, properly credited
      </h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
        Our waste category photos and homepage hero photo are real photographs. Each image is reused under its
        photographer&apos;s licence, with the original source and attribution listed below.
      </p>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {CREDITS.map((credit) => (
          <article key={credit.category} className="surface-card overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={credit.image}
              alt={credit.alt}
              loading="lazy"
              className="h-48 w-full object-cover"
            />
            <div className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F6B46]">
                {credit.category}
              </p>
              <h2 className="mt-2 font-display text-base font-bold leading-snug text-ink">{credit.title}</h2>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Photo by <span className="font-medium text-ink">{credit.author}</span>
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <a
                  href={credit.licenseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0F6B46] hover:underline"
                >
                  {credit.license} <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href={credit.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-muted hover:text-[#0F6B46] hover:underline"
                >
                  Source <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>

      <Link href="/" className="btn btn-outline mt-8 h-11 min-h-0 gap-2 rounded-full border-line bg-white text-sm text-ink">
        <ArrowLeft className="h-4 w-4" /> Back to home
      </Link>
    </div>
  );
}
