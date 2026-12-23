// Nawra Tower: everything the site shows. Positions are measured on the pictures (2688 x 1520) and written as pixels of that size.
window.NAWRA = {
  size: [2688, 1520],

  // The tower. Each floor is one band across both volumes: [top left, bottom left, top right, bottom right].
  tower: {
    left: [1007, 1311], right: [1367, 1675],
    // from floor 22 down to floor 3 (floor 23 and the crown floor above it on the right are the penthouse)
    bands: [
      [207, 260, 209, 264], [260, 309, 264, 316], [309, 363, 316, 375], [363, 419, 375, 431], [419, 475, 431, 476], [475, 520, 476, 520],
      [520, 569, 520, 568], [569, 614, 568, 614], [614, 660, 614, 661], [660, 705, 661, 706], [705, 752, 706, 751], [752, 804, 751, 795],
      [804, 852, 795, 840], [852, 896, 840, 886], [896, 946, 886, 935], [946, 986, 935, 985], [986, 1030, 985, 1030], [1030, 1076, 1030, 1076],
      [1076, 1125, 1076, 1127], [1125, 1182, 1127, 1182]],
    penthouse: [155, 207, 81, 209],
    lobby: [540, 1182, 2130, 1400],
    gardens: [
      { name: 'Upper sky garden', floors: [17, 19], box: [1075, 365, 1311, 518] },
      { name: 'Lower sky garden', floors: [8, 10], box: [1075, 806, 1311, 944] }]
  },

  reserved: [5, 9, 14, 20],

  groups: [
    { key: 'penthouse', name: 'Penthouse', range: '23–24' },
    { key: 'high', name: 'High residences', range: '13–22', from: 22, to: 13 },
    { key: 'low', name: 'Fairway residences', range: '3–12', from: 12, to: 3 },
    { key: 'arrival', name: 'Lobby and arrival', range: 'G–2' }],

  plans: {
    residence: {
      image: 'residence', night: 'residence-night', facts: '4 bedrooms · 780 m²',
      rooms: [
        { id: 'res-living', name: 'Living room', line: 'The whole skyline, end to end', at: [1175, 1000] },
        { id: 'res-master', name: 'Master suite', line: 'Backlit onyx and a private balcony', at: [405, 1018] },
        { id: 'res-bath', name: 'Spa bathroom', line: 'A stone bath facing the sunset', at: [300, 640] }]
    },
    penthouse: {
      image: 'penthouse', night: 'penthouse-night', facts: '4 suites · 1,150 m² · private pool',
      rooms: [
        { id: 'ph-salon', name: 'Grand salon', line: 'A sunken lounge around the fire', at: [1357, 740] },
        { id: 'ph-master', name: 'Master suite', line: 'Wake up to the Burj Khalifa', at: [510, 640] },
        { id: 'ph-pool', name: 'Pool terrace', line: 'An infinity edge above the fairways', at: [1010, 992] }]
    }
  },

  arrival: {
    image: 'arrival',
    spots: [
      { id: 'entrance', name: 'The lobby', line: 'Three floors of light', at: [1344, 1005], look: [1344, 900, 2.0] },
      { id: 'fountain', name: 'Fountain drive', line: 'Your car is taken here', at: [1130, 1155], look: [1344, 1090, 1.8] },
      { id: 'fairway', name: 'The fairway', line: 'Tee off from the front door', at: [2480, 985], look: [2420, 930, 2.1] }]
  }
};
