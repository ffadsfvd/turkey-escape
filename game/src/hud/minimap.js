// The corner map: the stage drawn from above into the HUD canvas, with the exit, the hiding spots
// and hazards fixed in place and the turkey and farmer moving live, the farmer tinted by his state.
// It reads at a glance so the player always knows where the danger and the way out are.
export function createMinimap(canvas, stage) {
  const g = canvas.getContext('2d');
  const { minX, maxX, minZ, maxZ } = stage.bounds;
  const width = maxX - minX;
  const depth = maxZ - minZ;
  const margin = 12;
  const scale = Math.min((canvas.width - margin * 2) / width, (canvas.height - margin * 2) / depth);
  const offsetX = (canvas.width - width * scale) / 2;
  const offsetZ = (canvas.height - depth * scale) / 2;
  const toX = (x) => offsetX + (x - minX) * scale;
  const toZ = (z) => offsetZ + (z - minZ) * scale;

  const spots = stage.props.filter((prop) => ['haystack', 'pumpkins', 'table', 'sacks', 'cornpatch'].includes(prop.type));
  const ovens = stage.props.filter((prop) => prop.type === 'oven');
  const mud = (stage.hazards ?? []).filter((hazard) => hazard.type === 'mud' || hazard.type === 'slick');

  function dot(x, z, radius, color) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(toX(x), toZ(z), radius, 0, Math.PI * 2);
    g.fill();
  }

  function draw(snapshot) {
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = 'rgba(32,22,14,0.62)';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = 'rgba(246,231,200,0.5)';
    g.lineWidth = 2;
    g.strokeRect(offsetX, offsetZ, width * scale, depth * scale);

    for (const zone of mud) dot(zone.x, zone.z, (zone.r ?? 2) * scale, 'rgba(90,59,34,0.7)');
    for (const spot of spots) dot(spot.x, spot.z, 3.4, 'rgba(140,200,110,0.8)');
    for (const oven of ovens) {
      g.fillStyle = '#ff7a1a';
      g.fillRect(toX(oven.x) - 3, toZ(oven.z) - 3, 6, 6);
    }

    // The exit, a bright green chevron.
    const ex = toX(stage.exit.x);
    const ez = toZ(stage.exit.z);
    g.fillStyle = '#6ff07f';
    g.beginPath();
    g.moveTo(ex, ez - 6);
    g.lineTo(ex + 5, ez + 3);
    g.lineTo(ex - 5, ez + 3);
    g.closePath();
    g.fill();

    for (const corn of snapshot.cornPickups) if (!corn.taken) dot(corn.x, corn.z, 1.8, '#ffd27a');

    // Power-ups: a bright diamond each, in the effect's colour, until grabbed.
    for (const pu of snapshot.powerPickups ?? []) {
      if (pu.taken) continue;
      const px = toX(pu.x);
      const pz = toZ(pu.z);
      g.fillStyle = pu.def.swatch;
      g.strokeStyle = '#2b1a12';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(px, pz - 4.5);
      g.lineTo(px + 4.5, pz);
      g.lineTo(px, pz + 4.5);
      g.lineTo(px - 4.5, pz);
      g.closePath();
      g.fill();
      g.stroke();
    }

    // Farmer: colour by state, with a little facing wedge.
    const farmer = snapshot.farmer;
    const farmerColor = farmer.chasing ? '#ff5a46' : farmer.searching ? '#ffd23f' : '#e0884a';
    g.fillStyle = farmerColor;
    g.beginPath();
    g.arc(toX(farmer.x), toZ(farmer.z), 4.2, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = farmerColor;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(toX(farmer.x), toZ(farmer.z));
    g.lineTo(toX(farmer.x) + Math.sin(farmer.facing) * 10, toZ(farmer.z) + Math.cos(farmer.facing) * 10);
    g.stroke();

    // The hound, when the stage has one.
    if (snapshot.hound) {
      g.fillStyle = snapshot.hound.chasing ? '#ff8a3a' : '#b7773e';
      g.beginPath();
      g.arc(toX(snapshot.hound.x), toZ(snapshot.hound.z), 3.4, 0, Math.PI * 2);
      g.fill();
    }
    // Hettie, the second human seeker, where the stage has her: berry red, brighter when she hunts.
    if (snapshot.cook) {
      g.fillStyle = snapshot.cook.chasing ? '#ff4f8a' : '#c0507a';
      g.beginPath();
      g.arc(toX(snapshot.cook.x), toZ(snapshot.cook.z), 3.8, 0, Math.PI * 2);
      g.fill();
    }

    // Turkey, bright with a ring when hidden.
    const turkey = snapshot.turkey;
    if (turkey.hidden) {
      g.strokeStyle = '#8ef0a0';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(toX(turkey.x), toZ(turkey.z), 6, 0, Math.PI * 2);
      g.stroke();
    }
    dot(turkey.x, turkey.z, 4, '#fff1b0');
    g.strokeStyle = '#2b1a12';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(toX(turkey.x), toZ(turkey.z), 4, 0, Math.PI * 2);
    g.stroke();
  }

  return { draw };
}
