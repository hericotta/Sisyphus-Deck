#!/usr/bin/env bash
# Sequential sweep chain for de/fr/it/pt-PT/id/ja/ko (vi done, ru/th done segments).
set -u
export CROWDIN_PERSONAL_TOKEN="${CROWDIN_PERSONAL_TOKEN:?token required}"
export CROWDIN_PRODUCTION_WRITES_ENABLED=true
export CROWDIN_AGENT_CONFIRM=I_UNDERSTAND
cd "$(dirname "$0")/../.." || exit 1

bash scripts/localization/sweep-batches.sh de 7 265
bash scripts/localization/sweep-batches.sh fr 8 265
bash scripts/localization/sweep-batches.sh it 6 265
bash scripts/localization/sweep-batches.sh pt-PT 6 265
bash scripts/localization/sweep-batches.sh id 6 265
bash scripts/localization/sweep-batches.sh ja 6 265
bash scripts/localization/sweep-batches.sh ko 6 265
