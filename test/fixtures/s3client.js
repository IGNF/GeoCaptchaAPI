class S3Client {
  constructor() {
    this.count = 1;
  }
  bucketExists(bucketName) {
    if (bucketName === 'tiles') {
      return true;
    }
    return false;
  }
}

export default S3Client;
