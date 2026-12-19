'use strict';

/* ════════════════════════════════════════════════════════════════
   projects-data.js — project list for projects.html

   TO ADD / REMOVE / REORDER A PROJECT: edit the list below. The
   reel footer on every project page (js/site-chrome.js) reads this
   same list, so it always matches.
   thumb: small picture used in that reel.
   desc : short description (desktop hover text, phone pop-up),
          polished from Rito's own text at their request.
   cats : category buttons that light this project up
          (keys of PROJECT_CATEGORIES below).
════════════════════════════════════════════════════════════════ */
var PROJECT_CATEGORIES = [
  { key: 'consumer',   label: 'Consumer electronics' },
  { key: 'exhibition', label: 'Exhibition design'    },
  { key: 'furniture',  label: 'Furniture'            },
  { key: 'uiux',       label: 'UI/UX'                },
];

var PROJECTS = [
  { name: 'tides',      url: 'projects/tides.html',          img: 'images/projects/bg/tides.jpg',
    thumb: 'images/projects/bg/tides.jpg',
    cats: ['consumer', 'uiux'],
    desc: 'A household device that brings people together without distracting notifications. One press saves a conversation or makes a plan. A 16-week project spanning research and full physical and digital product development.' },
  { name: 'train',      url: 'projects/v13/train.html',      img: 'images/projects/bg/train.jpg',
    thumb: 'images/projects/lego train.png',
    cats: [],
    desc: 'A sketch-driven design project: a toy train for Athearn that follows the brand\u2019s design language and hides a spy camera inside.' },
  { name: 'mask',       url: 'projects/v13/mask.html',       img: 'images/projects/bg/mask.jpg',
    thumb: 'images/projects/mask.png',
    cats: ['consumer', 'uiux'],
    desc: 'A smart wearable that detects pollutants and allergens, so people know what they\u2019re breathing in polluted environments. Created in a human-centered design course, where we wrote a research paper and built the product from its findings.' },
  { name: 'booth',      url: 'projects/v13/booth.html',      img: 'images/projects/bg/booth.jpg',
    thumb: 'images/projects/booth.png',
    cats: ['exhibition'],
    desc: 'A trade show booth for outdoor equipment brand Black Diamond. A brand study and 10\u00a0x\u00a010\u00a0in scale model featuring climbing shoes as the hero product.' },
  { name: 'calculator', url: 'projects/v13/calculator.html', img: 'images/projects/bg/calculator.jpg',
    thumb: 'images/projects/Calculator.png',
    cats: ['consumer'],
    desc: 'A calculator designed in Shure\u2019s brand language. It follows the visual cues and brand rules of Shure\u2019s existing products and is built around an existing calculator\u2019s PCB.' },
  { name: 'chair',      url: 'projects/v13/chair.html',      img: 'images/projects/bg/chair.jpg',
    thumb: 'images/projects/Chair.png',
    cats: ['furniture'],
    desc: 'A chair for the Andreu World design competition. A high-fidelity scale model that captures the intersection of nature and modern design.' },
  { name: 'bus app',    url: 'projects/v13/bus-app.html',    img: 'images/projects/bg/bus-app.jpg',
    thumb: 'images/projects/Bus.png',
    cats: ['uiux'],
    desc: 'A 2025 UI/UX overhaul of the UIUC bus app. A study of the current app, other navigation products, and video games led to a high-fidelity prototype made in Figma.' },
  { name: 'timer',      url: 'projects/v13/timer.html',      img: 'images/projects/bg/timer.jpg',
    thumb: 'images/projects/Timer.png',
    cats: ['consumer'],
    desc: 'A Pomodoro timer with simple animations and an ergonomic form that invites interaction, like an hourglass.' },
  { name: 'flux stove', url: 'projects/v13/flux-stove.html', img: 'images/projects/bg/flux-stove.jpg',
    thumb: 'images/projects/Flux.png',
    cats: ['consumer'],
    desc: 'An adaptive stovetop that learns how you like your food and takes over, so you can focus on other things. Designed for the AI Embedded in Everyday Objects course.' },
  { name: 'dragon',     url: 'projects/v13/dragon.html',     img: 'images/projects/bg/dragon.jpg',
    thumb: 'images/projects/Dragon.jpeg',
    cats: ['exhibition'],
    desc: 'A mycelium dragon ceiling fixture designed to encourage students. Made in the Sustainability in Manufacturing studio course.' },
  { name: 'shelf',      url: 'projects/v13/shelf.html',      img: 'images/projects/bg/shelf.jpg',
    thumb: 'images/projects/Organization (shelf).jpeg',
    cats: ['furniture'],
    desc: 'A small bookshelf organization system designed for a specific client and environment, guided by market research and user interviews.' },
  { name: 'fashion',    url: 'projects/v13/fashion.html',    img: 'images/projects/bg/fashion.jpg',
    thumb: 'images/projects/Fashion.jpg',
    cats: [],
    desc: 'A fashion illustration portfolio of flats, collections, and mood boards.' },
];
