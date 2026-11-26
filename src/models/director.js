const mongoose = require('mongoose');

const directorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true
    },
    password: {
      type: String,
      required: true,
      select: false
    },
    movies: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Movie'
      }
    ]
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, value) {
        delete value.password;
        return value;
      }
    }
  }
);

module.exports = mongoose.model('Director', directorSchema);
