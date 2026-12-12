// Puerta pública de la capa engine.
export { createContentLoader, ContentError, loadLesson, loadExercise, loadScene, loadGame } from './content-loader.js';
export { LessonRunner } from './lesson-runner.js';
export { registerScreenType } from './screens/registry.js';
export { Stage } from './scene/stage.js';
export { createConductor } from './scene/conductor.js';
export { RECIPES } from './scene/recipes.js';
