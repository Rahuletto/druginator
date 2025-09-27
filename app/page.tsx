'use client'
import Image from 'next/image'
import React from 'react'
import drug from '@/assets/drug.png'
import Card from '@/components/Card'
import { items, type Item } from '@/lib/items'

const page = () => {
  const scrollToFeatures = () => {
    const features = document.getElementById('features');
    if (features) {
      features.scrollIntoView({ behavior: 'smooth' });
    }
  }
  return (
    <main className='flex flex-col items-center justify-center min-h-screen px-32 py-18'>
        <div className='flex items-center justify-between w-full min-h-[90vh]'>
            <div className='flex flex-col gap-6'>
                <h1 className='text-6xl text-white underline decoration-accent decoration-6 font-medium tracking-tight'>Druginator</h1>
                <p className='text-lg text-white/80 max-w-2xl font-light'>Drug discovery doesn’t have to be slow and complicated. With Druginator, you just enter a molecule and instantly see how it might behave toxicity, solubility, binding, and more</p>

                <div className='flex gap-4 mt-8'>
                  <button onClick={() => scrollToFeatures()} className='px-6 py-3 text-lg bg-accent text-black'>Get Started</button>
                  <button className='px-6 py-3 text-lg bg-black text-white'>Learn More</button>
                </div>
            </div>
            <Image
            src={drug}
            alt="drug"
            width={400}
            height={400}
            />
        </div>
        
        <div id="features" className='mt-32 flex items-start justify-start w-full min-h-[90vh] flex-col'>
          <h2 className='text-4xl text-white font-medium text-left underline decoration-accent decoration-6'>Tools</h2>

          <div className='grid grid-cols-3 gap-4 w-full h-full mt-6'>
            {items.map((item: Item) => (
              <Card key={item.slug} {...item} />
            ))}
          </div>
        </div>
    </main>
  )
}

export default page