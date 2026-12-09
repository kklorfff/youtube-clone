# YouTube Clone — MVP description

## 1. Project overview

The project is a simplified video-sharing web application inspired by YouTube. Users can create accounts, browse and search a catalogue of videos, open a video page, comment, like videos and subscribe to channels. Authenticated users can add a YouTube video link to the catalogue.

The MVP focuses on the core interaction between a React frontend, an Express backend and a PostgreSQL database. Video files are not uploaded to the project server; the application stores external YouTube URLs and embeds the corresponding player.

## 2. User roles

- **Visitor:** can browse and search videos and read comments.
- **Registered user:** can sign in, add a video link, like or unlike videos, post comments and subscribe or unsubscribe to channels.

## 3. Minimum features

1. Registration and login using email and password.
2. Secure password hashing and JWT-based authentication.
3. Display videos stored in the database.
4. Search by video title, description or channel name.
5. Open a video and play it through the YouTube embed player.
6. Add a video using its title, description, YouTube URL and optional thumbnail URL.
7. Like and unlike a video.
8. View and post comments.
9. Subscribe to and unsubscribe from a channel.

## 4. Database structure

The application uses a PostgreSQL database named `youtube_clone`.

### `users`

Stores registered accounts. Main fields: `id` (primary key), `username`, `email`, `password_hash`, `created_at`.

### `videos`

Stores video metadata and the external video link. Main fields: `id` (primary key), `title`, `description`, `video_url`, `thumbnail_url`, `user_id` (foreign key to `users.id`), `created_at`.

### `likes`

Stores user likes. Main fields: `id` (primary key), `user_id` (foreign key to `users.id`), `video_id` (foreign key to `videos.id`), `created_at`. A unique constraint on `(user_id, video_id)` prevents duplicate likes.

### `comments`

Stores comments associated with videos and their authors. Main fields: `id` (primary key), `content`, `user_id` (foreign key to `users.id`), `video_id` (foreign key to `videos.id`), `created_at`.

### `subscriptions`

Stores channel subscriptions. Main fields: `id` (primary key), `user_id` (foreign key to `users.id`), `channel_name`, `created_at`. A unique constraint on `(user_id, channel_name)` prevents duplicate subscriptions.

## 5. Application architecture

- **Frontend:** React components render the home page, video cards, video player, authentication form and interaction controls. The frontend communicates with the backend using HTTP requests.
- **Backend:** Express routes expose REST API endpoints for authentication, videos, likes, comments and subscriptions. JWT middleware protects operations that require a signed-in user.
- **Database:** PostgreSQL stores user accounts, video metadata, likes, comments and subscriptions.

## 6. Main user flow

1. A visitor opens the home page and the frontend requests the video catalogue from `GET /api/videos`.
2. The visitor searches; the frontend sends the search term to the same endpoint using the `search` query parameter.
3. A user registers or signs in. The backend verifies credentials and returns a JWT.
4. A signed-in user submits a video title, description and YouTube URL. The backend validates the request and stores the record in PostgreSQL.
5. A user opens a video and can like it, comment on it or subscribe to its channel. Protected requests include the JWT.

## 7. Scope limitations

- The application stores external YouTube links rather than hosting uploaded video files.
- The current MVP uses a simple channel name for subscriptions.
- Video categories, playlists, watch history, recommendations and administrative moderation are outside the minimum scope.
