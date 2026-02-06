class UrlRepositoryPort {
  async findByShortCode(shortCode) {
    throw new Error("Method findByShortCode() must be implemented");
  }

  async incrementClickCount(shortCode) {
    throw new Error("Method incrementClickCount() must be implemented");
  }
}

module.exports = UrlRepositoryPort;
