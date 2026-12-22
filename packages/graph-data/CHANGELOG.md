# Change Log

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/)
and this project adheres to [Semantic Versioning](https://semver.org/).

## [1.0.0]

### Added

- feat(#690): First version. Aggregates the analysis of a project that `@boundaries/analysis` returns into an architecture graph, whose nodes are groups of files that expand level by level and whose edges count the dependencies by verdict, and into breakdowns by element type, captured value, file category and policy. It runs in Node.js and in browsers.
