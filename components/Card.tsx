import React from 'react'
import Image from 'next/image'
import {useRouter} from 'next/navigation'


const Card = ({
    title,
    gif,
    description,
    slug
}: {
    title: string
    gif: string
    description: string
    slug: string
}) => {
    const router = useRouter()
    return (


        <div className="relative w-full group h-64 rounded-xl overflow-hidden mb-4 cursor-pointer hover:scale-105 transition-all duration-300" onClick={() => router.push(`/${slug}`)}>
            <Image
                src={gif}
                alt={title}
                fill
                className="object-cover w-full h-full"
                priority
            />
            <div className="absolute inset-0 bg-black/60" aria-hidden="true" />
            <div className="absolute top-0 left-0 w-full h-full flex flex-col gap-4 justify-start p-6 z-10">
                <h3 className='text-2xl font-medium'>{title}</h3>
                <p className='text-base font-light text-white/70'>{description}</p>

                <button className='bg-white absolute bottom-6 group-hover:bg-accent group-hover:text-black transition-all duration-300 left-6 text-black px-4 py-2 w-fit'>Open {title}</button>
            </div>
        </div>



    )
}

export default Card