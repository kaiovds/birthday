import React from 'react';

export function Navbar() {
  return (
    <nav className="fixed top-0 left-0 z-50 flex h-16 w-full flex-wrap content-center items-center justify-around gap-x-2 gap-y-1 border-b border-white/20 bg-white/10 px-2 text-sm shadow-sm backdrop-blur-md sm:flex-nowrap sm:justify-center sm:gap-x-6 sm:px-4 sm:text-base md:gap-x-8 lg:gap-x-10">
      <a
        href="#inicio"
        className="whitespace-nowrap font-semibold tracking-wide transition-colors hover:text-cyan-200"
      >
        Início
      </a>
      <a
        href="#detalhes"
        className="whitespace-nowrap font-semibold tracking-wide transition-colors hover:text-cyan-200"
      >
        Onde e Quando
      </a>
      <a
        href="#presenca"
        className="whitespace-nowrap font-semibold tracking-wide transition-colors hover:text-cyan-200"
      >
        Presença
      </a>
      <a
        href="#uploads"
        className="whitespace-nowrap font-semibold tracking-wide transition-colors hover:text-cyan-200"
      >
        Uploads
      </a>
      <a
        href="#mimos"
        className="whitespace-nowrap font-semibold tracking-wide transition-colors hover:text-cyan-200"
      >
        Mimos
      </a>
    </nav>
  );
}
