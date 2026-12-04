import type { Metadata } from "next";
import Image from "next/image";
import PageHead from "@/components/PageHead";
import photos from "@/content/gallery.json";
import type { GalleryPhoto } from "@/lib/gallery";

export const metadata: Metadata = {
  title: "Photo Gallery",
  description: "Photos from worship, fellowship and life together at MCC Knoxville.",
  alternates: { canonical: "/gallery" },
};

export default function GalleryPage() {
  const items = photos as GalleryPhoto[];
  return (
    <>
      <PageHead
        kicker="Photo Gallery"
        title="Life together."
        lede="Worship, fellowship, service and the moments that make MCC Knoxville home."
      />
      <section className="py-20 sm:py-28">
        <div className="wrap">
          {items.length ? (
            <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
              {items.map((photo) => (
                <figure key={photo.src} className="mb-5 break-inside-avoid overflow-hidden rounded-[1.5rem] bg-white shadow-sm">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    width={1200}
                    height={900}
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="h-auto w-full object-cover"
                  />
                  <figcaption className="px-5 py-4 text-center text-base font-medium leading-snug text-ink">
                    {photo.alt}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-2xl rounded-[2rem] border border-ink/10 bg-white p-10 text-center shadow-sm sm:p-14">
              <p className="kicker text-flame">Photos are coming soon</p>
              <h2 className="display mt-3 text-[clamp(2rem,5vw,3rem)]">Come back and see us.</h2>
              <p className="mt-4 text-lg leading-relaxed text-muted">We’re gathering favorite moments from worship and life together.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
