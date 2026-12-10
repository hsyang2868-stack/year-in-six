declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    TEACHER_EMAILS?: string;
    STUDENT_CODE_KEY?: string;
  }
}
