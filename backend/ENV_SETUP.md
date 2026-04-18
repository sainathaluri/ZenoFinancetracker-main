# Environment Setup

## Create .env file

Create a `.env` file in the `backend` folder with the following content:

```
DATABASE_URL=mysql+pymysql://zeno_user:amenGOTO45@@@localhost:3306/zenofinance
SECRET_KEY=your-super-secret-key-here-change-this
```

**Important:** The `.env` file is already in `.gitignore` and will not be committed to git.

## Install Dependencies

Make sure to install the new dependency:

```bash
pip install python-dotenv
```

Or install all requirements:

```bash
pip install -r requirements.txt
```

## Database Setup

Make sure MySQL is running and the database `zenofinance` exists with the user `zeno_user` having the password `amenGOTO45@@`.

The application will automatically create all tables when it starts.

