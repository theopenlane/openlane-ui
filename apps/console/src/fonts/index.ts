import localFont from 'next/font/local'

export const outfit = localFont({
  src: [
    {
      path: './Outfit-Regular.ttf',
      weight: '400',
      style: 'normal',
    },
    {
      path: './Outfit-Medium.ttf',
      weight: '500',
      style: 'medium',
    },
    {
      path: './Outfit-SemiBold.ttf',
      weight: '700',
      style: 'bold',
    },
    {
      path: './Outfit-ExtraBold.ttf',
      weight: '800',
      style: 'extrabold',
    },
  ],
  variable: '--font-outfit',
})

export const jetBrainsMono = localFont({
  src: [
    {
      path: './JetBrainsMono-Regular.ttf',
      weight: '400',
      style: 'normal',
    },
    {
      path: './JetBrainsMono-Medium.ttf',
      weight: '500',
      style: 'medium',
    },
    {
      path: './JetBrainsMono-Bold.ttf',
      weight: '700',
      style: 'bold',
    },
  ],
  variable: '--font-mono',
})
