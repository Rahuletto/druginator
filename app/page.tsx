"use client";
import Image from "next/image";
import drug from "@/assets/drug.png";
import Card from "@/components/Card";
import { type Item, items } from "@/lib/items";

const page = () => {
  const scrollToFeatures = () => {
    const features = document.getElementById("features");
    if (features) {
      features.scrollIntoView({ behavior: "smooth" });
    }
  };
  return (
    <main className="relative flex flex-col items-center justify-center min-h-screen px-32 py-18">
      <div className="absolute inset-0 w-screen h-screen border-b-4 border-accent border-opacity-50">
        <video
          src="https://res.cloudinary.com/dvude7m7p/video/upload/v1728069187/DrugForge/xgvwhrhiangak73qurm5.mp4"
          autoPlay
          loop
          muted
          className="w-full h-full object-cover opacity-15 "
          style={{
            filter: "hue-rotate(240deg)",
          }}
        />
      </div>

      <div className="relative z-10 mt-24 flex items-center justify-between w-full min-h-[90vh]">
        <div className="flex flex-col gap-6">
          <h1 className="text-6xl text-white underline decoration-accent decoration-6 font-medium tracking-tight">
            Druginator
          </h1>
          <p className="text-lg text-white/80 max-w-2xl font-light">
            Drug discovery doesn&apos;t have to be slow and complicated. With
            Druginator, you just enter a molecule and instantly see how it might
            behave toxicity, solubility, binding, and more
          </p>

          <div className="flex gap-4 mt-8">
            <button
              type="button"
              onClick={() => scrollToFeatures()}
              className="px-6 py-3 text-lg bg-accent text-black"
            >
              Get Started
            </button>
            <button
              className="px-6 py-3 text-lg bg-black text-white"
              type="button"
            >
              Learn More
            </button>
          </div>
        </div>
        <Image src={drug} alt="drug" width={400} height={400} />
      </div>

      <div
        id="features"
        className="relative z-10 mt-32 flex items-start justify-start w-full min-h-[90vh] pb-24 flex-col"
      >
        <h2 className="text-4xl text-white font-medium text-left underline decoration-accent decoration-6">
          Tools
        </h2>

        <div className="grid grid-cols-2 gap-4 w-full h-full mt-6">
          {items.map((item: Item) => (
            <Card key={item.slug} {...item} />
          ))}
        </div>
      </div>
    </main>
  );
};

export default page;
