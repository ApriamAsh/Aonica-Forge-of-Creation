// Aonica draft 0.4. Each pair is an inclusive d100 upper bound and result.
const tables = {
  "categories": {
    "Grasslands": [
      [9, "Trees"],
      [14, "Herbs/Mushrooms"],
      [34, "Water"],
      [44, "Stones"],
      [49, "Animals"],
      [54, "Minerals"],
      [59, "Crystals/Gems"],
      [64, "Volatiles"],
      [84, "Crops"],
      [94, "Animals"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Temperate Deciduous Forest": [
      [9, "Trees"],
      [19, "Herbs/Mushrooms"],
      [29, "Trees"],
      [49, "Water"],
      [59, "Stones"],
      [64, "Minerals"],
      [69, "Crystals/Gems"],
      [74, "Volatiles"],
      [79, "Crops"],
      [94, "Animals"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Wetlands": [
      [9, "Trees"],
      [24, "Herbs/Mushrooms"],
      [49, "Water"],
      [54, "Stones"],
      [59, "Minerals"],
      [64, "Crystals/Gems"],
      [69, "Volatiles"],
      [79, "Crops"],
      [94, "Animals"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Savannah": [
      [14, "Trees"],
      [19, "Water"],
      [24, "Herbs/Mushrooms"],
      [34, "Stones"],
      [39, "Minerals"],
      [44, "Crystals/Gems"],
      [49, "Volatiles"],
      [64, "Crops"],
      [94, "Animals"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Temperate Rainforest": [
      [9, "Trees"],
      [19, "Herbs/Mushrooms"],
      [29, "Trees"],
      [34, "Animals"],
      [49, "Water"],
      [59, "Stones"],
      [64, "Minerals"],
      [69, "Crystals/Gems"],
      [79, "Volatiles"],
      [84, "Crops"],
      [94, "Animals"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Tropical Jungle": [
      [9, "Trees"],
      [19, "Herbs/Mushrooms"],
      [34, "Trees"],
      [39, "Animals"],
      [54, "Water"],
      [64, "Stones"],
      [69, "Minerals"],
      [74, "Crystals/Gems"],
      [84, "Volatiles"],
      [89, "Crops"],
      [94, "Animals"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Tropical Seasonal Jungle": [
      [9, "Trees"],
      [19, "Herbs/Mushrooms"],
      [24, "Trees"],
      [29, "Animals"],
      [44, "Water"],
      [54, "Stones"],
      [59, "Minerals"],
      [64, "Crystals/Gems"],
      [74, "Volatiles"],
      [79, "Crops"],
      [94, "Animals"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Steppes": [
      [9, "Trees"],
      [19, "Water"],
      [29, "Stones"],
      [34, "Minerals"],
      [39, "Stones"],
      [44, "Crystals/Gems"],
      [54, "Volatiles"],
      [59, "Crops"],
      [74, "Animals"],
      [79, "Water"],
      [84, "Crops"],
      [94, "Animals"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Taiga": [
      [4, "Trees"],
      [9, "Herbs/Mushrooms"],
      [29, "Trees"],
      [39, "Water"],
      [54, "Stones"],
      [59, "Crystals/Gems"],
      [64, "Minerals"],
      [69, "Crops"],
      [94, "Animals"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Mountains": [
      [4, "Trees"],
      [9, "Herbs/Mushrooms"],
      [14, "Trees"],
      [29, "Water"],
      [39, "Stones"],
      [49, "Volatiles"],
      [54, "Stones"],
      [74, "Minerals"],
      [79, "Crops"],
      [89, "Crystals/Gems"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Cold Desert": [
      [4, "Trees"],
      [9, "Water"],
      [14, "Herbs/Mushrooms"],
      [34, "Stones"],
      [39, "Volatiles"],
      [59, "Minerals"],
      [64, "Crystals/Gems"],
      [69, "Crops"],
      [74, "Crystals/Gems"],
      [84, "Volatiles"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Tundra": [
      [4, "Trees"],
      [9, "Herbs/Mushrooms"],
      [19, "Water"],
      [34, "Stones"],
      [44, "Minerals"],
      [49, "Stones"],
      [54, "Crystals/Gems"],
      [59, "Volatiles"],
      [64, "Crops"],
      [89, "Animals"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Hot Desert": [
      [4, "Trees"],
      [9, "Herbs/Mushrooms"],
      [24, "Stones"],
      [29, "Volatiles"],
      [54, "Minerals"],
      [59, "Volatiles"],
      [64, "Crops"],
      [79, "Crystals/Gems"],
      [84, "Volatiles"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Glacier": [
      [4, "Herbs/Mushrooms"],
      [14, "Stones"],
      [19, "Minerals"],
      [54, "Water"],
      [74, "Crystals/Gems"],
      [79, "Volatiles"],
      [94, "Animals"],
      [99, "Liquids"],
      [100, "Anomaly"]
    ],
    "Ocean": [
      [69, "Water"],
      [84, "Animals"],
      [94, "Stones"],
      [99, "Crystals/Gems"],
      [100, "Anomaly"]
    ],
    "Lake": [
      [79, "Water"],
      [94, "Animals"],
      [99, "Herbs/Mushrooms"],
      [100, "Anomaly"]
    ]
  },
  "types": {
    "Minerals": [
      [19, "Iron"],
      [29, "Copper"],
      [39, "Lithium"],
      [49, "Tin"],
      [54, "Cobalt"],
      [59, "Pyrite"],
      [67, "Titanium"],
      [74, "Bismuth"],
      [81, "Gold"],
      [87, "Isulatium"],
      [91, "Vitanium"],
      [94, "Aquilium"],
      [97, "Conductium"],
      [99, "Ebonite"],
      [100, "Adamantium"]
    ],
    "Water": [
      [39, "Saltwater"],
      [59, "Freshwater"],
      [69, "Teeming Waters"],
      [79, "Hidden Valley"],
      [89, "Deep Water"],
      [93, "Aquifers"],
      [96, "Below Water Cave System"],
      [99, "Hot Springs"],
      [100, "Slice of Heaven"]
    ],
    "Liquids": [
      [19, "Crude Oil"],
      [29, "Pinkwater"],
      [39, "Whitewater"],
      [49, "Blackwater"],
      [54, "Goldflow"],
      [59, "Arniwa"],
      [67, "Acid Pool"],
      [74, "Sap Pool"],
      [81, "Arcana Pool"],
      [87, "Lava Spring"],
      [91, "Shimmer Water"],
      [94, "Aqua Vitalis"],
      [97, "Deathwater"],
      [99, "Noxus"],
      [100, "Godwater"]
    ],
    "Crops": [
      [39, "Grain Crops"],
      [59, "Vegetable Crops"],
      [69, "Material Crop"],
      [74, "Nut Crop"],
      [79, "Fruit Crop"],
      [89, "Dye Crop"],
      [93, "Spice Crop"],
      [95, "Divine Grain"],
      [97, "Divine Vegetable"],
      [99, "Divine Fruit"],
      [100, "Divine Nut"]
    ],
    "Herbs/Mushrooms": [
      [39, "Edible"],
      [59, "Medical"],
      [69, "Poisonous"],
      [79, "Psychedelic"],
      [89, "Incense"],
      [93, "Smoked"],
      [96, "Luxury Dye"],
      [99, "Arcane"],
      [100, "Divine"]
    ],
    "Stones": [
      [39, "Clay"],
      [59, "Sand"],
      [69, "Salt"],
      [79, "Obsidian"],
      [89, "Slate"],
      [93, "Granite"],
      [96, "Marble"],
      [99, "Hardsand"],
      [100, "Arcsand"]
    ],
    "Crystals/Gems": [
      [19, "Glass"],
      [29, "Luxcryst"],
      [39, "Arcana Crystal"],
      [49, "Opal"],
      [54, "Jade"],
      [59, "Quartz"],
      [67, "Jasper"],
      [74, "Ruby"],
      [81, "Emerald"],
      [87, "Sapphire"],
      [91, "Peridot"],
      [94, "Diamond"],
      [97, "Tlani"],
      [99, "Dione"],
      [100, "Etershard"]
    ],
    "Animals": [
      [19, "Small Herbivore"],
      [29, "Small Omnivore"],
      [39, "Small Carnivore"],
      [49, "Medium Herbivore"],
      [54, "Medium Omnivore"],
      [59, "Medium Carnivore"],
      [67, "Large Herbivore"],
      [74, "Large Omnivore"],
      [81, "Large Carnivore"],
      [87, "Small Arcane"],
      [91, "Medium Arcane"],
      [94, "Large Arcane"],
      [97, "Flying Apex"],
      [99, "Cloud Rider"],
      [100, "Divine Beasts"]
    ],
    "Trees": [
      [39, "Softwood Tree"],
      [59, "Hardwood Tree"],
      [69, "Fruit Tree"],
      [79, "Whitewood Tree"],
      [89, "Blackwood Tree"],
      [93, "Arcane Fruit Tree"],
      [96, "Lifewood Tree"],
      [99, "Deathwood Tree"],
      [100, "Divine Fruit Tree"]
    ],
    "Volatiles": [
      [19, "Marsh Gas"],
      [34, "Steam"],
      [49, "Sulfur Fumes"],
      [59, "Mineral Vapor"],
      [69, "Frost Mist"],
      [79, "Luminous Gas"],
      [87, "Dream Vapor"],
      [93, "Sky Gas"],
      [97, "Aether Vapor"],
      [99, "Null Vapor"],
      [100, "Divine Breath"]
    ],
    "Anomaly": [
      [10, "Singing Cairns"],
      [20, "Sunken Archive"],
      [30, "Mirror Lake"],
      [40, "Ancestor Gate"],
      [50, "Copper Colossus"],
      [60, "Hollow Crown"],
      [70, "Orchard of Glass"],
      [80, "Pilgrim Steps"],
      [88, "Sleeping Forge"],
      [94, "Rift of Whispers"],
      [99, "Vault of Names"],
      [100, "The First Door"]
    ]
  },
  "features": {
    "Grasslands": [
      "Deep Loam",
      "Thorn Brake"
    ],
    "Temperate Deciduous Forest": [
      "Oak Stand",
      "Fallen Trunks"
    ],
    "Temperate Rainforest": [
      "Moss Beds",
      "Tangled Roots"
    ],
    "Savannah": [
      "Watering Hole",
      "Tall Grass"
    ],
    "Steppes": [
      "Windbreak",
      "Wild Grazing"
    ],
    "Wetlands": [
      "Reed Beds",
      "Sinking Mud"
    ],
    "Tropical Jungle": [
      "Canopy Fruit",
      "Hanging Vines"
    ],
    "Tropical Seasonal Jungle": [
      "Monsoon Basin",
      "Dry Scrub"
    ],
    "Taiga": [
      "Resin Pines",
      "Snowdrift"
    ],
    "Mountains": [
      "Narrow Pass",
      "Scree"
    ],
    "Cold Desert": [
      "Salt Crust",
      "Wind Scour"
    ],
    "Hot Desert": [
      "Oasis",
      "Shifting Dunes"
    ],
    "Tundra": [
      "Lichen Mat",
      "Permafrost"
    ],
    "Glacier": [
      "Ice Cave",
      "Crevasse"
    ],
    "Lake": [
      "Spawning Bed",
      "Reeds"
    ],
    "Ocean": [
      "Reef",
      "Shoal"
    ]
  }
}
if (typeof module !== 'undefined') module.exports = tables
