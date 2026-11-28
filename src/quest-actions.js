/**
 * Presentation semantics for all quest choices, including rejected hypotheses.
 * A destination describes the proposed end point, NEVER permission to move:
 * callers must require choice.correct and a resolved state before applying it.
 * kind describes the chosen operation, not the picture nearest its button.
 * Membrane sides are compartments; landmarks alone cannot represent them.
 */
const transform = (extra = {}) => ({ kind: 'transform', ...extra });
const travel = (destination, extra = {}) => ({ kind: 'travel', destination, ...extra });
const membrane = (destination, sideBefore, sideAfter) => ({ kind: 'membrane', destination, sideBefore, sideAfter });
const inward = () => membrane('enterocyte', 'intestinal-lumen', 'enterocyte-cytosol');
const outward = () => membrane('blood', 'enterocyte-cytosol', 'villus-blood');
const lymphExit = () => membrane('lymph', 'enterocyte-cytosol', 'villus-lymph');
const sugarCell = () => ({
  // These existing scenes combine GLUT4 entry with the selected intracellular fate.
  energy: membrane('cell','tissue-exterior','tissue-cytosol'),
  'blood-glycogen': travel('blood'),
  store: membrane('cell','tissue-exterior','tissue-cytosol'),
});
const sugarExit = () => ({lymph:lymphExit(),glut2:outward(),digest:transform()});
const portal = () => ({muscle:travel('cell'),gut:travel('stomach'),liver:travel('liver')});
const sugarLiver = () => ({circulation:travel('cell',{sideAfter:'tissue-exterior'}),'mandatory-store':transform(),duct:travel('cell')});

export const actionSpecs = {
  'st-mouth': {pepsin:transform(),amylase:transform(),absorb:travel('blood')},
  'st-stomach': {move:travel('intestine'),pepsin:transform(),liver:travel('liver')},
  'st-amylase': {gland:travel('pancreas'),sglt1:inward(),amylase:transform()},
  'st-brush': {brush:transform(),bile:transform(),glut2:transform()},
  'st-entry': {glut5:inward(),sglt1:inward(),micelle:inward()},
  'st-exit': sugarExit(),
  'st-portal': portal(),
  'st-liver': sugarLiver(),
  'st-cell': sugarCell(),

  'la-mouth': {amylase:transform(),pepsin:travel('stomach'),brush:travel('intestine')},
  'la-split': {'glucose-fructose':transform(),'glucose-galactose':transform(),whole:inward()},
  'la-entry': {sglt1:inward(),glut5:inward(),lymph:travel('lymph')},
  'la-exit': sugarExit(),
  'la-portal': portal(),
  'la-liver': sugarLiver(),
  'la-cell': sugarCell(),

  'su-mouth': {brush:travel('intestine'),pepsin:travel('stomach'),blood:travel('blood')},
  'su-split': {'two-glucose':transform(),galactose:transform(),fructose:transform()},
  'su-entry': {swap:inward(),separate:inward(),whole:inward()},
  'su-exit': sugarExit(),
  'su-portal': portal(),
  'su-liver': sugarLiver(),
  'su-cell': sugarCell(),

  'pr-mouth': {stomach:travel('stomach'),blood:travel('blood'),amylase:transform()},
  'pr-stomach': {acid:transform(),pepsin:transform(),bile:transform()},
  'pr-intestine': {whole:transform(),'amino-only':transform(),small:transform()},
  'pr-entry': {pept1:inward(),glut5:inward(),chylomicron:inward()},
  // Intracellular peptide hydrolysis precedes the selected outward transport.
  'pr-exit': {lymph:lymphExit(),blood:outward(),food:transform()},
  'pr-portal': portal(),
  'pr-liver': {depot:transform(),bile:travel('cell'),tissue:travel('cell',{sideAfter:'tissue-cytosol'})},
  'pr-cell': {synthesis:transform(),energy:transform(),original:transform()},

  'fa-mouth': {liver:travel('liver'),intestine:travel('intestine'),blood:travel('blood')},
  'fa-bile': {bile:transform(),amylase:transform(),pepsin:transform()},
  'fa-lipase': {'bile-enzyme':transform(),lpl:transform(),lipase:transform()},
  'fa-micelle': {whole:inward(),components:inward(),chylomicron:inward()},
  'fa-pack': {pack:transform(),glucose:transform(),sglt1:outward()},
  'fa-lymph': {portal:travel('liver'),never:transform(),duct:travel('blood')},
  // Release is local lipolysis at the capillary, not whole-particle entry into a cell.
  'fa-lpl': {lpl:transform(),pancreatic:transform(),bile:transform()},
  'fa-entry': {enter:membrane('cell','tissue-exterior','tissue-cytosol'),'atp-blood':transform(),micelle:travel('intestine')},
  'fa-cell': {energy:transform(),glycogen:transform(),store:transform()},
};

/** Initial compartment of scenes whose organ label hides a membrane boundary. */
export const sceneCompartments = {
  'st-brush':'intestinal-lumen', 'st-entry':'intestinal-lumen', 'st-exit':'enterocyte-cytosol',
  'la-split':'intestinal-lumen', 'la-entry':'intestinal-lumen', 'la-exit':'enterocyte-cytosol',
  'su-split':'intestinal-lumen', 'su-entry':'intestinal-lumen', 'su-exit':'enterocyte-cytosol',
  'pr-entry':'intestinal-lumen', 'pr-exit':'enterocyte-cytosol',
  'fa-micelle':'intestinal-lumen', 'fa-pack':'enterocyte-cytosol',
  'st-cell':'tissue-exterior', 'la-cell':'tissue-exterior', 'su-cell':'tissue-exterior',
  'pr-cell':'tissue-cytosol', 'fa-entry':'tissue-exterior', 'fa-cell':'tissue-cytosol',
};
