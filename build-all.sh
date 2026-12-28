#!/usr/bin/env bash
# Builds the mod for every Minecraft target in versions/ and copies the jars to build/release/.
# Gradle needs Java 25 (set JAVA_HOME if it is not the default).
set -euo pipefail
cd "$(dirname "$0")"

rm -rf build/release
mkdir -p build/release

for file in versions/*.properties; do
    target="$(basename "$file" .properties)"
    echo "=== Building for Minecraft ${target}"
    # Don't pick up the jars of the previous target (1.20.1 has no NeoForge jar of its own)
    rm -rf fabric/build/libs forge/build/libs neoforge/build/libs
    ./gradlew build -Pmc="${target}"
    for loader in fabric forge neoforge; do
        if [ -d "${loader}/build/libs" ]; then
            find "${loader}/build/libs" -name '*.jar' ! -name '*-sources.jar' -exec cp {} build/release/ \;
        fi
    done
done

echo "=== Jars:"
ls -1 build/release
