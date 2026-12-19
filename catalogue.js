/* THRYD. — offline catalogue snapshot.
   The published site reads products.json. This copy lets index.html
   open straight from disk, where fetch() is blocked. */
window.THRYD_CATALOGUE = {
  "drop": "Drop 01",
  "updated": "2026-12-11",
  "products": [
    {
      "id": "the-double",
      "name": "The Double",
      "price": 1290,
      "type": "Graphic hoodie",
      "fit": "Oversized",
      "tone": "Ink / bone",
      "colors": [
        {
          "name": "Ink",
          "hex": "#161514"
        }
      ],
      "desc": "A heavyweight fleece hoodie with two faces and one match printed bone-on-ink across the chest. Dropped shoulder, kangaroo pocket, ribbed cuff — nothing else on it.",
      "tier": "rack",
      "views": {
        "side": "assets/products/p1/side.webp",
        "front": "assets/products/p1/front.webp",
        "back": "assets/products/p1/back.webp"
      },
      "hooks": {
        "side": 3.62,
        "front": 3.33,
        "back": 3.84
      }
    },
    {
      "id": "the-soft-riot",
      "name": "The Soft Riot",
      "price": 1150,
      "type": "Cropped anorak",
      "fit": "Boxy",
      "tone": "Blush / bone",
      "colors": [
        {
          "name": "Blush",
          "hex": "#f4c6d0"
        }
      ],
      "desc": "A cropped zip anorak in washed blush, elastic at the hem and cuff so it rides high on the waist. Runs in bone too — switch it on the tag.",
      "tier": "rack",
      "views": {
        "side": "assets/products/p2/side.webp",
        "front": "assets/products/p2/front.webp",
        "back": "assets/products/p2/back.webp"
      },
      "hooks": {
        "side": 4.2,
        "front": 4.14,
        "back": 4.74
      }
    },
    {
      "id": "the-oath",
      "name": "The Oath",
      "price": 790,
      "type": "Tee",
      "fit": "Boxy",
      "tone": "Ink / bone",
      "colors": [
        {
          "name": "Ink",
          "hex": "#161514"
        }
      ],
      "desc": "A boxy black tee in garment-dyed cotton, washed until the print cracks. Wide across the chest, straight through the body, sits at the hip.",
      "tier": "rack",
      "views": {
        "side": "assets/products/its-us-tee-black/side.webp",
        "front": "assets/products/its-us-tee-black/front.webp"
      },
      "hooks": {
        "side": 3.38,
        "front": 4.49
      }
    },
    {
      "id": "the-worn-signal",
      "name": "The Worn Signal",
      "price": 740,
      "type": "Tee",
      "fit": "Boxy",
      "tone": "Indigo / ochre",
      "colors": [
        {
          "name": "Indigo",
          "hex": "#5f7896"
        }
      ],
      "desc": "An indigo tee bleached back to a sun-faded blue, distressed through the print and raw at the hem. Looks like it has already had three summers.",
      "tier": "rack",
      "views": {
        "side": "assets/products/distressed-logo-t/side.webp",
        "front": "assets/products/distressed-logo-t/front.webp"
      },
      "hooks": {
        "side": 2.12,
        "front": 4.22
      }
    },
    {
      "id": "the-blank",
      "name": "The Blank",
      "price": 690,
      "type": "Tee",
      "fit": "Relaxed",
      "tone": "Bone / red",
      "colors": [
        {
          "name": "Bone",
          "hex": "#f2ece1"
        }
      ],
      "desc": "Heavy jersey in bone with one small red mark at the chest. Straight cut, clean shoulder, nothing to explain.",
      "tier": "rack",
      "views": {
        "side": "assets/products/silicone-tee/side.webp",
        "front": "assets/products/silicone-tee/front.webp"
      },
      "hooks": {
        "side": 2.91,
        "front": 3.53
      }
    }
  ]
};
