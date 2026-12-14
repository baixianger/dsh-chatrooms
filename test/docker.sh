#!/usr/bin/env bash
# Run from anywhere. No host profile, ports, credentials or mounted write targets.
set -euo pipefail
cd "$(dirname "$0")/../.."
COPYFILE_DISABLE=1 tar --format=ustar --exclude=.git --exclude=node_modules --exclude=internal -cf - dsh-{chatrooms,bridge,chat,webhooks} |
  docker run --rm -i --entrypoint sh dsh-lab:0.3.0-rc.1 -ec '
    tar xf -
    export DSH_INSTALL_DIR="$(npm root -g)/@deepseek-ai/dsh"
    node --test dsh-chatrooms/test/*.test.mjs
    mkdir -p "$DSH_HOME/profiles/web"
    cd "$DSH_HOME/profiles/web"
    # Resolve unpublished builds locally, without adding them as profile dependencies.
    node --input-type=module <<"JS"
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const suite = require("/lab/dsh-chatrooms/package.json");
const overrides = ["nodeLinker: hoisted", "autoInstallPeers: false", "overrides:"];
for (const [name, version] of Object.entries(suite.dependencies)) {
  assert.equal(require(`/lab/${name}/package.json`).version, version, name);
  overrides.push(`  ${name}: file:/lab/${name}`);
}
writeFileSync("pnpm-workspace.yaml", overrides.join("\n") + "\n");
writeFileSync("package.json", JSON.stringify({name:"connect-lab",private:true,dsh:{profile:{bundles:["@deepseek-ai/dsh-base","@deepseek-ai/dsh-web-app"]}}}));
JS
    dsh plugin --profile web add file:/lab/dsh-chatrooms
    node /lab/dsh-chatrooms/test/boot.mjs
    # Standalone Node needs the same peers provided by the DSH runtime loader.
    ln -s "$DSH_INSTALL_DIR/node_modules" /lab/node_modules
    node --input-type=module < /lab/dsh-chatrooms/test/routes-lab.mjs
  '
