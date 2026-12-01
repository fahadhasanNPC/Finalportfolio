import mongoose from 'mongoose';

const { Schema } = mongoose;
const Mixed = Schema.Types.Mixed;

const ProfileSchema = new Schema(
  {
    key: { type: String, default: 'main', unique: true },
    data: { type: Mixed, default: {} },
    settings: { type: Mixed, default: {} },
  },
  { timestamps: true, minimize: false }
);

const ItemSchema = new Schema(
  {
    type: { type: String, required: true, index: true },
    data: { type: Mixed, default: {} },
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
  },
  { timestamps: true, minimize: false }
);

const MessageSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 120 },
    email: { type: String, required: true, maxlength: 200 },
    subject: { type: String, maxlength: 200, default: '' },
    body: { type: String, required: true, maxlength: 5000 },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const AdminSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    // Two-factor authentication
    totpEnabled: { type: Boolean, default: false },
    totpSecret: { type: String, default: '' },
    totpPending: { type: String, default: '' },
    totpLastStep: { type: Number, default: -1 },
    recoveryCodes: { type: [String], default: [] },
    // Brute-force protection
    failedAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    // Bumping this signs out every device
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Movies and shows imported from an IMDb CSV export (one document, key 'imdb').
const LibraryItemSchema = new Schema(
  {
    id: { type: String, required: true }, // IMDb id, e.g. tt0468569
    title: { type: String, required: true, maxlength: 300 },
    year: { type: String, default: '' },
    kind: { type: String, enum: ['movie', 'tv'], default: 'movie' },
    status: { type: String, enum: ['watched', 'want'], default: 'watched' },
    rating: { type: Number, default: null }, // your rating, 1 to 10
    imdbRating: { type: Number, default: null },
    genres: { type: String, default: '' },
    poster: { type: String, default: '' }, // '' = not looked up yet, 'none' = no poster found
    added: { type: String, default: '' },
  },
  { _id: false }
);

const LibrarySchema = new Schema(
  {
    key: { type: String, default: 'imdb', unique: true },
    items: { type: [LibraryItemSchema], default: [] },
  },
  { timestamps: true }
);

// Things visitors suggest. Only ones you approve appear on the site.
const SuggestionSchema = new Schema(
  {
    category: { type: String, required: true },
    title: { type: String, required: true, maxlength: 120 },
    note: { type: String, maxlength: 400, default: '' },
    name: { type: String, maxlength: 60, default: '' },
    approved: { type: Boolean, default: false },
    seen: { type: Boolean, default: false },
    ipHash: { type: String, default: '', index: true },
  },
  { timestamps: true }
);

const VisitSchema = new Schema({
  day: { type: String, required: true, unique: true }, // YYYY-MM-DD
  count: { type: Number, default: 0 },
});

export const Profile = mongoose.models.Profile || mongoose.model('Profile', ProfileSchema);
export const Item = mongoose.models.Item || mongoose.model('Item', ItemSchema);
export const Message = mongoose.models.Message || mongoose.model('Message', MessageSchema);
export const Admin = mongoose.models.Admin || mongoose.model('Admin', AdminSchema);
export const Library = mongoose.models.Library || mongoose.model('Library', LibrarySchema);
export const Suggestion = mongoose.models.Suggestion || mongoose.model('Suggestion', SuggestionSchema);
export const Visit = mongoose.models.Visit || mongoose.model('Visit', VisitSchema);
