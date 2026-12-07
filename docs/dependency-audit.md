# Dependency audit review

The recorded npm audit reports **19 findings: 18 moderate and one high**, all in development tooling. The production-only audit reports zero. See the [full audit](dependency-audit.json), [production-only audit](dependency-audit-production.json) and [dependency paths](dependency-paths.txt). `npm audit fix` was run without `--force`; it did not eliminate these findings. No arbitrary major overrides were introduced.

| Package | Installed versions | Affected range reported by npm | Fix assessment |
|---|---|---|---|
| @angular-eslint/builder | 21.4.0 | `21.0.2-alpha.0 - 21.4.1-alpha.8` | Reported fix does not resolve the pinned dependency graph with compatible audit fix |
| @angular-eslint/schematics | 21.4.0 | `21.0.2-alpha.0 - 21.4.1-alpha.8` | Reported fix does not resolve the pinned dependency graph with compatible audit fix |
| @angular/build | 21.2.32 | `>=19.2.0-next.0` | npm suggests a major change |
| @angular/cli | 21.2.32 | `19.0.0-next.0 - 22.1.0-rc.0` | npm suggests a major change |
| @sigstore/tuf | 4.0.2 | `<=4.0.2` | npm suggests a major change |
| @tufjs/models | 4.1.0 | `1.0.1 - 5.0.2` | npm suggests a major change |
| angular-eslint | 21.4.0 | `21.0.2-alpha.0 - 21.4.1-alpha.8` | npm suggests a major change |
| glob | 13.0.7, 7.2.3 | `<=14.0.5` | npm suggests a major change |
| ignore-walk | 8.0.0 | `6.0.2 - 9.0.0` | npm suggests a major change |
| karma | 6.4.4 | `*` | npm suggests a major change |
| karma-jasmine | 5.1.0 | `<=0.3.5 || >=1.0.0` | npm suggests a major change |
| karma-jasmine-html-reporter | 2.2.0 | `*` | No fix reported |
| minimatch | 10.2.6, 11.0.10, 3.1.5 | `7.0.0 - 11.0.7` | npm suggests a major change |
| npm-packlist | 10.0.4 | `8.0.1 - 10.0.4` | npm suggests a major change |
| pacote | 21.5.1 | `17.0.2 - 21.5.3` | npm suggests a major change |
| rimraf | 3.0.2 | `2.3.0 - 3.0.2 || 4.2.0 - 6.1.3` | npm suggests a major change |
| sigstore | 4.1.1 | `1.6.0 - 4.1.1` | npm suggests a major change |
| tar | 7.5.24 | `<=8.0.1` | Reported fix does not resolve the pinned dependency graph with compatible audit fix |
| tuf-js | 4.1.0 | `1.1.2 - 6.0.2` | npm suggests a major change |

The high finding is **tar 7.5.24**, reached via Angular CLI → pacote and via pacote → @npmcli/run-script → node-gyp. The reported safe range starts at tar 8.0.2; consumers request tar 7. Upgrading that major beneath consumers without compatibility evidence was rejected as a solution. Moderate findings include glob/minimatch through Karma, Cucumber, and Angular CLI signing/package tooling. Some npm suggestions downgrade Karma integration to obsolete releases or move Angular CLI/Angular ESLint to another major; those are incompatible with this checkpoint.

These tools process packages, archives, and filesystem globs during development and testing. Use trusted dependencies and inputs; audit findings remain unresolved and must be reassessed before broader distribution. The runtime nginx image contains only built frontend assets, not Node development dependencies. This does not erase the development-tooling risks.
