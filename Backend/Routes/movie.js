import express from 'express'
import { getMovie ,currentMovies,getSingleMovie,removeMovieFromGroup, cancelShowController, getAvailableMovies} from '../controller/movieController.js';

const movieRouter=express.Router();

movieRouter.get('/getmovie',getMovie)
movieRouter.post('/getmovie',getMovie)
movieRouter.get('/getsinglemovie/:id',getSingleMovie)
movieRouter.get('/currentMovie',currentMovies)
movieRouter.post('/currentMovie',currentMovies)
movieRouter.delete('/:groupId/:movieId', removeMovieFromGroup);
movieRouter.post("/cancel-show", cancelShowController);
// Add this route
movieRouter.get("/get-available-movies", getAvailableMovies);

export default movieRouter
