import {mkdir,cp} from 'node:fs/promises';
await mkdir('dist/docs',{recursive:true});
for(const file of ['index.html','src','assets']) await cp(file,`dist/${file}`,{recursive:true});
for(const file of ['solution.html','userflow.html','solution.pdf','userflow.pdf','SCIENCE.md','DMITRY_MATERIALS.md','STARCH_ASSESSMENT_TEST_REPORT.md','REVISION_TZ.md','REVISION_TEST_REPORT.md','SCIENCE_REVISION.md','REVISION_REQUIREMENTS_REVIEW.md','REVISION_DESIGN_REVIEW.md','REVISION_UX_REVIEW.md']) await cp(`docs/${file}`,`dist/docs/${file}`);
console.log('Статическая версия готова в dist/');
