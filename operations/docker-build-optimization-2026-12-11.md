# Mastodon Docker image build optimization (BUILD-001, 2026-12-11)

## Scope and outcome {#scope-and-outcome}

On 2026-12-11 (JST), the Mustard operator investigated recurring late-stage Docker build delays. Three experimental images were built from the same Mastodon 4.7.8 / Ruby 4.0.10 source checkpoint using separate local image tags. The accepted source patch excludes local temporary artifacts and prepares writable directories before precompiling Bootsnap as the runtime user.

Observed build time fell from 1,776 to 371 seconds (79.1% shorter than experiment 2). Image size fell from 1,145,375,673 to 812,211,533 bytes (29.1% smaller than the existing production image). Isolated checks passed; the patch was committed locally. The optimized image was **not deployed**. The decision is to carry the patch into the next Mastodon upgrade and perform normal deployment verification then.

## Initial evidence and risk {#initial-evidence-and-risk}

The historical 4.7.7 final ownership-change step took 2,298.5 seconds; equivalent timing for the original 4.7.8 production build was not captured. The inspected Docker storage configuration reported overlay2, extfs and metacopy disabled. The production image had a 75 MB Bootsnap layer followed by a 204 MB directory/ownership layer.

The initial hypothesis was redundant copying during recursive ownership changes. Docker documents how OverlayFS can copy lower-layer files when their metadata changes. This explains a plausible mechanism, not an independently traced kernel-level cause of the observed duration.

Experiments used separate image tags, preserved existing images and local files, and did not replace production containers, modify database or media data, reindex search, change the storage driver or prune the build cache. Build CPU, memory and disk I/O still share the production host. Qualitative planning ratings were 1/5 for the isolated experiment and 2/5 for future adoption risk, with high expected maintenance benefit; these are judgments, not measured failure probabilities.

## Experiments and measurements {#experiments-and-measurements}

| Metric | Existing 4.7.8 | Experiment 1 | Experiment 2 | Experiment 3 |
| --- | ---: | ---: | ---: | ---: |
| Wall-clock build (s) | Not recorded | 1776 | 1776 | 371 |
| Recursive ownership command (s) | Not recorded | Not separated | 1599.245 | 0.001 |
| Bootsnap command (s) | Not recorded | Not separated | 2.475 | 6.333 |
| Relevant final layers (rounded MB) | 75 + 204 | 204 | 129 + 75 | 0 + 75 |
| Image size (bytes) | 1145375673 | 1070402575 | 1070402653 | 812211533 |

1. Experiment 1 combined the two final build instructions into one layer. It removed about 75 MB of image size but the combined step still took 1,619.4 seconds. Isolated validation passed.
2. Experiment 2 moved ownership preparation before precompilation and ran Bootsnap as the Mastodon user. Timing each command showed that the ownership command, not Bootsnap, dominated the build even before new cache generation. The 129 MB ownership layer and unchanged total duration motivated inspection of the pre-existing temporary files. The image built successfully; separate isolated runtime validation of this intermediate image was not performed.
3. Experiment 3 retained the experiment 2 Dockerfile and excluded the local temporary directory from the build context. The ownership command fell to 0.001 seconds and Bootsnap completed in 6.333 seconds. The final image passed the isolated checks below.

The builds used the default BuildKit builder, linux/amd64, image loading, plain progress logs and the same original SOURCE_COMMIT value. Existing build caches were retained; logs and patches were saved separately for each experiment. These were sequential, cache-assisted observations, not repeated cold builds with pinned inputs and controlled load. The image size is Docker's reported size, not measured transfer volume or net host disk savings. The historical 4.7.7 step is not a like-for-like baseline.

## Root-cause investigation {#root-cause-investigation}

The local temporary directory occupied 234 MiB: approximately 170 MiB of cache (169 MiB Bootsnap), 63 MiB RuboCop cache and 1.1 MiB RSpec output. There were 36,976 regular files and 37,532 owner/group inventory entries; all entries were owned by ubuntu:ubuntu. Git tracked no files in this directory. The ignore rules did not exclude it.

The Dockerfile copied the source tree into both the precompiler and final stages. The precompiler removed its own temporary directory, but the final stage copied the source independently. Thus local development artifacts were available to the final image's recursive ownership change. Removing them from the build context while retaining experiment 2's Dockerfile nearly eliminated the measured ownership cost. This strongly supports the context-contamination diagnosis; exact per-file copy-up costs were not instrumented.

## Accepted patch {#accepted-patch}

Append the following rule to the root ignore file:

```dockerignore
tmp
```

The relevant final Dockerfile instructions became:

```dockerfile
RUN \
  # Prepare writable directories before generating caches
  mkdir -p -m 0775 /opt/mastodon/tmp; \
  mkdir -p /opt/mastodon/public/system; \
  chown mastodon:mastodon /opt/mastodon/public/system; \
  time chown -R mastodon:mastodon /opt/mastodon/tmp;

# Set the running user for precompilation and runtime
USER mastodon

RUN \
  # Generate Bootsnap caches with runtime ownership
  time BUNDLE_FROZEN=true BUNDLE_WITHOUT=development:test \
    bundle exec bootsnap precompile --gemfile app/ lib/ config/;
```

The patch retains Bootsnap, the existing runtime user and ownership preparation; it does not remove recursive ownership handling entirely. The exclusion does not delete the local files. The scope is two files: `.dockerignore` and `Dockerfile`.

## Isolated validation {#isolated-validation}

Checks used disposable containers with no network or production mounts. The initial experiment 1 comparison stopped because Bundler attempted to write Gemfile.lock as the runtime user; explicitly freezing dependencies and excluding development/test groups resolved the test harness issue without changing file permissions.

| Check | Existing image / experiment 1 | Experiment 3 |
| --- | --- | --- |
| Runtime UID/GID | 991/991 | 991/991 |
| tmp, tmp/cache, public/system modes | 775, 775, 755 | 775, 755, 755 |
| Runtime ownership and write checks | Pass | Pass |
| Cache file count before boot probe | 34287 | 13010 |
| Cache disk usage | 273 MiB | 103 MiB |
| Bundler dependency check / Bootsnap load | Pass | Pass |
| Mastodon / Ruby | 4.7.8 / 4.0.10 | 4.7.8 / 4.0.10 |
| Seven selected file SHA-256 checks | Match | Match |
| Frontend asset presence | Pass | Pass |
| RuboCop and RSpec artifact absence | Not tested | Pass |
| libvips / FFmpeg / ffprobe | Not part of experiment 1 check | 8.18.5 / 9.0.2 / 9.0.2 |

Selected checksums covered Gemfile.lock, the Featured Tag model, three Nori search files and two JSON-LD files. The cache directory mode changed, but runtime-user ownership and writability passed. The smaller cache is expected after excluding development artifacts. Asset presence and checksums do not establish full application behavior or actual Bootsnap cache hit rates.

## Adoption and next checkpoint {#adoption-and-next-checkpoint}

- Original local source: `05b81bb576f06115f9743e7848cbdb4188713fd8` on `upgrade-4.7.8`.
- Accepted local branch: `perf/bootsnap-layer-optimization-20261211`.
- Local commit: `980eebf947ba12fb2c4a72cfc38608c58e61a594`.
- The experiment 3 image ID was `sha256:086166ab052a049aa17d149f2545870992ca8e94ddc7c5696c175a1e7fec106c`. It was built before the accepted commit, with the original SOURCE_COMMIT and the verified uncommitted patch; it is not an image built from the new commit.
- Patch comparison, whitespace check and clean worktree assertion passed. Two files changed (10 insertions, 8 deletions). Git hooks were bypassed for this commit because of the previously known local hook environment issue. Remote source push is not confirmed.

No further optimization experiment is required for this objective. Preserve the accepted commit and existing rollback resources. Explicitly inherit the accepted commit when preparing the next upgrade, check upstream changes for conflicts and build a correctly labeled image. Verify runtime ownership, dependency/asset integrity and image versions before deployment; verify Web, Sidekiq, Streaming health, public endpoint and Nori index compatibility after deployment. Full Rails startup, search, media and federation behavior have not been tested in experiment 3. Production deployment remains a separate checkpoint.

Do not generalize the observed 79.1% reduction to every build or assume every project's temporary directory can be excluded safely. Verify required build inputs and other Dockerfile targets before adopting equivalent ignore rules. Review the patch when changing upstream build architecture.

## References {#references}

- [Mastodon 4.7.8 upgrade](../update-log/4-7-8-security-upgrade-2026-12-11.md)
- [Docker build context](https://docs.docker.com/build/concepts/context/)
- [Docker build cache optimization](https://docs.docker.com/build/cache/optimize/)
- [OverlayFS storage driver](https://docs.docker.com/engine/storage/drivers/overlayfs-driver/)
- [Beginner's Docker build performance troubleshooting guide (Korean, mastodon-ko-handbook)](https://github.com/thanksstevenkim/mastodon-ko-handbook/blob/main/docs/troubleshooting/docker-build-performance.md)
