FROM amazonlinux:2023

# curl is not listed: Amazon Linux 2023 ships curl-minimal, and installing the
# full curl package conflicts with it and aborts the image build.
# libatomic is needed by the official Node 26 binary, which fails to start with
# "libatomic.so.1: cannot open shared object file" without it.
RUN dnf install -y \
      tar \
      xz \
      gzip \
      findutils \
      libatomic \
    && dnf clean all \
    && rm -rf /var/cache/dnf

# Node from the official tarball rather than a distro package, so the version is
# pinned exactly. The build and the demos use the same version: it satisfies the
# minimum declared in the library's `engines` field, so running the demos on it
# checks that the shipped output works there.
ARG NODE_VERSION=26.15.1
RUN curl -fsSL "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.xz" \
    | tar -xJ -C /usr/local --strip-components=1

WORKDIR /app

CMD ["node", "--version"]
