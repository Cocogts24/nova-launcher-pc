// Microsoft Store / Xbox : paquets Windows qui portent un MicrosoftGame.config
const { test } = require('node:test');
const assert = require('node:assert');
const { familyName, parseAppxManifest, parseGameConfig, findLogo, msstoreGames } = require('../stores/msstore');

const MC_ID = 'Microsoft.4297127D64EC6_2.6.2.0_x64__8wekyb3d8bbwe';
const ROB_ID = 'ROBLOXCorporation.RobloxGDK_2.749.1425.0_x64__55nm5eh3cm0pr';
const MANIFEST_MC = '<?xml version="1.0"?><Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10" xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"><Identity Name="Microsoft.4297127D64EC6" Publisher="CN=Microsoft" Version="2.6.2.0" /><Properties><DisplayName>Minecraft Launcher</DisplayName><Logo>StoreLogo.png</Logo></Properties><Applications><Application Id="Minecraft" Executable="GameLaunchHelper.exe" EntryPoint="Windows.FullTrustApplication"><uap:VisualElements DisplayName="Minecraft Launcher" Square150x150Logo="GraphicsLogo.png" Square44x44Logo="SmallLogo.png" Description="Minecraft" BackgroundColor="transparent" /></Application></Applications></Package>';
const MANIFEST_ROB = MANIFEST_MC.replace('Id="Minecraft"', 'Id="Game"').replace(/DisplayName="Minecraft Launcher"/, 'DisplayName="Roblox"').replace('Square150x150Logo="GraphicsLogo.png"', 'Square150x150Logo="Assets\\GraphicsLogo.png"');
const CONFIG_ROB = '<?xml version="1.0"?><Game configVersion="1"><Identity Name="ROBLOXCorporation.RobloxGDK" Publisher="CN=Roblox" Version="2.749.1425.0" /><ShellVisuals DefaultDisplayName="Roblox" PublisherDisplayName="Roblox Corporation" Square150x150Logo="Assets/GraphicsLogo.png" StoreLogo="Assets/StoreLogo.png" /></Game>';
const CONFIG_XBOX = CONFIG_ROB.replace('DefaultDisplayName="Roblox"', 'DefaultDisplayName="Xbox"');

test('familyName enlève version et architecture', () => {
  assert.equal(familyName(MC_ID), 'Microsoft.4297127D64EC6_8wekyb3d8bbwe');
  assert.equal(familyName(ROB_ID), 'ROBLOXCorporation.RobloxGDK_55nm5eh3cm0pr');
});

test('parseAppxManifest lit la première application', () => {
  assert.deepEqual(parseAppxManifest(MANIFEST_MC), { appId: 'Minecraft', displayName: 'Minecraft Launcher', logo: 'GraphicsLogo.png' });
  assert.deepEqual(parseAppxManifest('<Package/>'), { appId: null, displayName: null, logo: null });
});

test('parseGameConfig lit le nom affiché', () => {
  assert.deepEqual(parseGameConfig(CONFIG_ROB), { name: 'Roblox' });
  assert.deepEqual(parseGameConfig(''), { name: null });
});

test('findLogo prend la plus grande échelle disponible', () => {
  const deps = { readdir: (d) => (d === 'C:\\WA\\Rob\\Assets' ? ['GraphicsLogo.scale-100.png', 'GraphicsLogo.scale-200.png', 'GraphicsLogo.scale-150.png', 'StoreLogo.png'] : d === 'C:\\WA\\MC' ? ['GraphicsLogo.png', 'StoreLogo.png'] : []), exists: () => false };
  assert.equal(findLogo('C:\\WA\\Rob', 'Assets/GraphicsLogo.png', deps), 'C:\\WA\\Rob\\Assets\\GraphicsLogo.scale-200.png');
  assert.equal(findLogo('C:\\WA\\MC', 'GraphicsLogo.png', deps), 'C:\\WA\\MC\\GraphicsLogo.png');
  assert.equal(findLogo('C:\\WA\\Vide', 'Logo.png', deps), null);
});

const roots = { [MC_ID]: 'C:\\WA\\MC', [ROB_ID]: 'C:\\WA\\Rob', 'Microsoft.GamingApp_1.0_x64__8wekyb3d8bbwe': 'C:\\WA\\Xbox', 'Microsoft.FilePicker_1.0_neutral__cw5n1h2txyewy': 'C:\\Windows\\SystemApps\\FP' };
const reg = { appx: Object.entries(roots).map(([id, root]) => ({ id, root })) };
const files = {
  'C:\\WA\\MC\\MicrosoftGame.config': CONFIG_ROB.replace('DefaultDisplayName="Roblox"', 'DefaultDisplayName="Minecraft Launcher"'),
  'C:\\WA\\MC\\AppxManifest.xml': MANIFEST_MC,
  'C:\\WA\\Rob\\MicrosoftGame.config': CONFIG_ROB,
  'C:\\WA\\Rob\\AppxManifest.xml': MANIFEST_ROB,
  'C:\\WA\\Xbox\\MicrosoftGame.config': CONFIG_XBOX,
  'C:\\WA\\Xbox\\AppxManifest.xml': MANIFEST_ROB,
};
const deps = {
  exists: (p) => p in files,
  readFile: (p) => files[p] || '',
  readdir: (d) => (d === 'C:\\WA\\Rob\\Assets' ? ['GraphicsLogo.scale-200.png'] : d === 'C:\\WA\\MC' ? ['GraphicsLogo.png'] : []),
};

test('msstoreGames garde les paquets « jeu », sans l\'application Xbox', () => {
  const games = msstoreGames(reg, deps);
  assert.deepEqual(games.map((g) => g.id), ['Microsoft.4297127D64EC6_8wekyb3d8bbwe', 'ROBLOXCorporation.RobloxGDK_55nm5eh3cm0pr']);
  assert.deepEqual(games.map((g) => g.name), ['Minecraft Launcher', 'Roblox']);
});

test('msstoreGames décrit Roblox et le lance par Windows', () => {
  const rob = msstoreGames(reg, deps)[1];
  assert.equal(rob.kind, 'msstore');
  assert.equal(rob.dir, 'C:\\WA\\Rob');
  assert.equal(rob.exe, null);
  assert.equal(rob.iconPath, 'C:\\WA\\Rob\\Assets\\GraphicsLogo.scale-200.png');
  assert.deepEqual(rob.launch, { file: 'explorer.exe', args: ['shell:AppsFolder\\ROBLOXCorporation.RobloxGDK_55nm5eh3cm0pr!Game'] });
  assert.deepEqual(rob.match, []);
});

test('msstoreGames remplace un nom « ms-resource » par le nom du paquet', () => {
  const m = MANIFEST_ROB.replace('DisplayName="Roblox"', 'DisplayName="ms-resource:AppName"');
  const r = { appx: [{ id: ROB_ID, root: 'C:\\WA\\Res' }] };
  const d = { exists: (p) => p === 'C:\\WA\\Res\\AppxManifest.xml' || p === 'C:\\WA\\Res\\MicrosoftGame.config', readFile: (p) => (p.endsWith('AppxManifest.xml') ? m : '<Game><ShellVisuals Square150x150Logo="x.png" /></Game>'), readdir: () => [] };
  assert.equal(msstoreGames(r, d)[0].name, 'ROBLOXCorporation.RobloxGDK');
});
