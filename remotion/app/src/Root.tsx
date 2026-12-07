import React from 'react';
import {Composition} from 'remotion';
import {Title} from './Title';

export const Root: React.FC = () => (
  <Composition
    id="Title"
    component={Title}
    durationInFrames={150}
    fps={30}
    width={1280}
    height={720}
    defaultProps={{title: 'Made with Remotion on this Mac'}}
  />
);
