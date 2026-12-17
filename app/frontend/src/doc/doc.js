import {convertFile} from 'asciidoctor'
import {cpSync, rmSync} from 'node:fs'

await convertFile("src/doc/doc.adoc", { to_dir:'public/doc', to_file: 'index.html', standalone: true, safe: 'unsafe', mkdirs:true});

// index.html refererer til images/, så bildene må ligge ved siden av den.
rmSync("public/doc/images", {recursive: true, force: true});
cpSync("src/doc/images", "public/doc/images", {recursive: true});

